/**
 * Puts the dummy TEST UNIT (tests/fixtures/content/staging-test-unit.json) into
 * the app on LOCAL or STAGING, through the real content pipeline:
 *
 *   save (author) → send for review → approve (a DIFFERENT reviewer) →
 *   make live → build release → upload file → check → activate
 *
 * The author and reviewer are two clearly labelled test bots, each logging in
 * with a password plus an authenticator code, exactly like real admins. The
 * database's own rules (no self-approval, two-step login) all apply.
 *
 * It refuses to run against production. To take the test unit back OUT of
 * the app (before launch), run with --remove.
 *
 *   npm run content:test-unit -- --target local
 *   npm run content:test-unit -- --target staging           (needs root .env)
 *   npm run content:test-unit -- --target staging --remove
 *
 * Staging needs these in the git-ignored root .env (see .env.example):
 *   SUPABASE_STAGING_URL, SUPABASE_STAGING_ANON_KEY, SUPABASE_STAGING_SERVICE_ROLE_KEY
 */
import { execFileSync } from 'node:child_process';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { parseReleaseBundle, validateUnit } from '@scaffold/content-schema';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const ROOT = resolve(__dirname, '../..');
const UNIT_FILE = resolve(ROOT, 'tests/fixtures/content/staging-test-unit.json');
const BUCKET = 'content-releases';

type Target = { name: 'local' | 'staging'; url: string; anonKey: string; serviceKey: string };

// ── Settings ───────────────────────────────────────────────────────

function readDotEnv(): Record<string, string> {
  try {
    const out: Record<string, string> = {};
    for (const line of readFileSync(resolve(ROOT, '.env'), 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m) out[m[1]!] = m[2]!.replace(/^["']|["']$/g, '');
    }
    return out;
  } catch {
    return {};
  }
}

function getTarget(name: string): Target {
  if (name === 'local') {
    const out = execFileSync('npx', ['supabase', 'status', '-o', 'env'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    const get = (k: string) => out.match(new RegExp(`^${k}="?([^"\\n]+)"?$`, 'm'))?.[1] ?? '';
    return {
      name,
      url: get('API_URL'),
      anonKey: get('ANON_KEY'),
      serviceKey: get('SERVICE_ROLE_KEY'),
    };
  }
  if (name === 'staging') {
    const e = { ...readDotEnv(), ...process.env };
    const t: Target = {
      name,
      url: e.SUPABASE_STAGING_URL ?? '',
      anonKey: e.SUPABASE_STAGING_ANON_KEY ?? '',
      serviceKey: e.SUPABASE_STAGING_SERVICE_ROLE_KEY ?? '',
    };
    const missing = Object.entries({
      SUPABASE_STAGING_URL: t.url,
      SUPABASE_STAGING_ANON_KEY: t.anonKey,
      SUPABASE_STAGING_SERVICE_ROLE_KEY: t.serviceKey,
    })
      .filter(([, v]) => !v)
      .map(([k]) => k);
    if (missing.length) fail(`Add ${missing.join(', ')} to the root .env file (see .env.example).`);
    return t;
  }
  return fail(
    'This script only runs against --target local or --target staging. Never production.',
  );
}

function fail(message: string): never {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
}

function step(message: string) {
  console.log(`• ${message}`);
}

// ── Authenticator codes (TOTP, RFC 6238), so the bots log in like real admins ──

function base32Decode(s: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of s.replace(/=+$/, '').toUpperCase()) {
    const v = alphabet.indexOf(c);
    if (v === -1) throw new Error('bad base32');
    bits += v.toString(2).padStart(5, '0');
  }
  const bytes = bits.match(/.{8}/g) ?? [];
  return Buffer.from(bytes.map((b) => parseInt(b, 2)));
}

export function totp(secret: string, time = Date.now()): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(time / 1000 / 30)));
  const h = createHmac('sha1', base32Decode(secret)).update(counter).digest();
  const offset = h[h.length - 1]! & 0xf;
  const code = (h.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return String(code).padStart(6, '0');
}

// ── Test bots ──────────────────────────────────────────────────────

const BOTS = {
  author: {
    email: 'test-author-bot@scaffold.invalid',
    roles: ['author', 'publisher'],
    profile: { display_name: 'Test bot (author)', qualification: null },
  },
  reviewer: {
    email: 'test-reviewer-bot@scaffold.invalid',
    roles: ['reviewer'],
    profile: {
      display_name: 'Test bot (reviewer)',
      qualification: 'Test bot: not a real reviewer',
    },
  },
} as const;

/** Makes sure the bot exists with its roles, then returns a client logged in at aal2. */
async function botClient(t: Target, admin: SupabaseClient, bot: (typeof BOTS)[keyof typeof BOTS]) {
  // A fresh random password every run, so no bot password is ever stored anywhere.
  const password = randomBytes(24).toString('base64url');
  const { data: list, error: listErr } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (listErr) throw listErr;
  let user = list.users.find((u) => u.email === bot.email);
  if (user) {
    const { error } = await admin.auth.admin.updateUserById(user.id, { password });
    if (error) throw error;
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email: bot.email,
      password,
      email_confirm: true,
    });
    if (error) throw error;
    user = data.user;
  }
  const id = user.id;

  // The profile row is made by a trigger for app users; admins need is_adult set
  // so nothing else trips over it. Roles and admin profile, via the service key.
  const { error: rolesErr } = await admin.from('admin_roles').upsert(
    bot.roles.map((role) => ({ user_id: id, role })),
    { onConflict: 'user_id,role' },
  );
  if (rolesErr) throw rolesErr;
  const { error: profErr } = await admin
    .from('admin_profiles')
    .upsert({ user_id: id, ...bot.profile }, { onConflict: 'user_id' });
  if (profErr) throw profErr;

  // Start each run with a fresh authenticator, so no secret is stored anywhere.
  const { data: factors } = await admin.auth.admin.mfa.listFactors({ userId: id });
  for (const f of factors?.factors ?? []) {
    await admin.auth.admin.mfa.deleteFactor({ userId: id, id: f.id });
  }

  const client = createClient(t.url, t.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: signInErr } = await client.auth.signInWithPassword({ email: bot.email, password });
  if (signInErr) throw new Error(`${bot.email} couldn't log in: ${signInErr.message}`);
  const { data: enrol, error: enrolErr } = await client.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: 'test bot',
    issuer: 'Scaffold admin (test bot)',
  });
  if (enrolErr) throw enrolErr;
  const { error: verifyErr } = await client.auth.mfa.challengeAndVerify({
    factorId: enrol.id,
    code: totp(enrol.totp.secret),
  });
  if (verifyErr) throw verifyErr;
  return client;
}

async function rpc<T>(
  client: SupabaseClient,
  fn: string,
  args: Record<string, unknown>,
): Promise<T> {
  const { data, error } = await client.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data as T;
}

// ── Publish: the same steps the admin panel's Publish button will take ──

async function publish(t: Target, publisher: SupabaseClient, note: string) {
  const prepared = await rpc<{ version: number; bundle: unknown }[]>(publisher, 'prepare_release', {
    note,
  });
  const { version, bundle } = prepared[0]!;
  const text = JSON.stringify(bundle);
  const check = parseReleaseBundle(text, version);
  if (!check.ok)
    fail(`Release ${version} failed the app's checks (${check.reason}). Nothing activated.`);
  const sha256 = createHash('sha256').update(text, 'utf8').digest('hex');
  const path = `releases/${version}.json`;
  step(`Built release ${version} (${check.bundle.units.length} unit(s)); uploading ${path}`);
  const { error: upErr } = await publisher.storage
    .from(BUCKET)
    .upload(path, new Blob([text], { type: 'application/json' }), {
      contentType: 'application/json',
      upsert: false,
    });
  if (upErr) throw new Error(`upload: ${upErr.message}`);

  // Download it back from the public address the app uses, and check it's byte-for-byte right.
  const res = await fetch(`${t.url}/storage/v1/object/public/${BUCKET}/${path}`);
  const back = await res.text();
  if (createHash('sha256').update(back, 'utf8').digest('hex') !== sha256) {
    fail(`The uploaded file didn't download back identically. Release ${version} NOT activated.`);
  }
  await rpc(publisher, 'activate_release', {
    release_version: version,
    storage_path: path,
    file_sha256: sha256,
  });
  step(`Activated release ${version}. The app will pick it up next time it opens.`);
}

// ── Main ───────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const targetName = args[args.indexOf('--target') + 1] ?? '';
  if (!args.includes('--target')) fail('Say where: --target local or --target staging.');
  const remove = args.includes('--remove');
  const t = getTarget(targetName);
  if (/prod/i.test(t.url)) fail('That address looks like production. Refusing.');
  console.log(`\nTest unit → ${t.name.toUpperCase()} (${t.url})${remove ? ': REMOVING' : ''}\n`);

  const doc = JSON.parse(readFileSync(UNIT_FILE, 'utf8')) as { id: string; title: string };
  const valid = validateUnit(doc);
  if (!valid.ok)
    fail(
      `The test unit breaks the content rules: ${valid.problems.map((p) => `${p.where}: ${p.message}`).join('; ')}`,
    );
  if (!doc.title.startsWith('TEST UNIT')) fail('The test unit must be titled "TEST UNIT…".');

  const admin = createClient(t.url, t.serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  step('Logging in the test bots (password + authenticator code)');
  const author = await botClient(t, admin, BOTS.author);

  if (remove) {
    await rpc(author, 'set_unit_live', { unit_id: doc.id, make_live: false });
    step('Took the test unit out of the app');
    await publish(t, author, 'Remove test unit');
    return;
  }

  const reviewer = await botClient(t, admin, BOTS.reviewer);
  const { data: existing } = await author
    .from('content_units')
    .select('content_hash, status')
    .eq('id', doc.id)
    .maybeSingle();
  const hash = await rpc<string>(author, 'save_unit', {
    doc,
    expected_hash: existing?.content_hash ?? null,
  });
  const { data: now } = await author
    .from('content_units')
    .select('status')
    .eq('id', doc.id)
    .single();
  step(`Saved the test unit (${now?.status})`);

  if (now?.status === 'draft') {
    await rpc(author, 'submit_unit_for_review', { unit_id: doc.id, expected_hash: hash });
    step('Sent for review');
  }
  if (now?.status !== 'approved') {
    await rpc(reviewer, 'review_unit', {
      unit_id: doc.id,
      expected_hash: hash,
      decision: 'approved',
      notes:
        'Automated approval of the dummy TEST UNIT (scripts/content/publish-test-unit.ts). Not real content.',
    });
    step('Approved by the test reviewer bot');
  }
  await rpc(author, 'set_unit_live', { unit_id: doc.id, make_live: true });
  step('Marked live');
  await publish(t, author, 'Test unit (dummy content)');
}

if (require.main === module) {
  main().catch((e: unknown) => {
    // Supabase returns some errors as plain objects ({ message, code, details }).
    const err = e as { message?: string; code?: string; details?: string; hint?: string };
    fail(
      [err.message ?? String(e), err.code && `code ${err.code}`, err.details, err.hint]
        .filter(Boolean)
        .join(' · '),
    );
  });
}
