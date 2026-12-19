/**
 * End-to-end check of the app's side: runs the app's REAL sync code
 * (apps/mobile/src/content/sync.ts) against a real Supabase, as a logged-out
 * app would, and prints what it ended up with.
 *
 *   npm run content:check-download -- --target local
 *   npm run content:check-download -- --target staging   (uses the root .env)
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { createClient } from '@supabase/supabase-js';

import {
  syncContent,
  type CachedRelease,
  type ContentDeps,
} from '../../apps/mobile/src/content/sync';

const ROOT = resolve(__dirname, '../..');

async function main() {
  let url: string;
  let anonKey: string;
  if (process.argv.includes('staging')) {
    const env = readFileSync(resolve(ROOT, '.env'), 'utf8');
    const get = (k: string) => env.match(new RegExp(`^${k}=(.+)$`, 'm'))?.[1]?.trim() ?? '';
    url = get('SUPABASE_STAGING_URL');
    anonKey = get('SUPABASE_STAGING_ANON_KEY');
  } else {
    const out = execFileSync('npx', ['supabase', 'status', '-o', 'env'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    const get = (k: string) => out.match(new RegExp(`^${k}="?([^"\\n]+)"?$`, 'm'))?.[1] ?? '';
    url = get('API_URL');
    anonKey = get('ANON_KEY');
  }
  // Only the public key: this sees exactly what a logged-out app sees.
  const supabase = createClient(url, anonKey, { auth: { persistSession: false } });
  let stored: CachedRelease | null = null;
  const reports: string[] = [];
  const deps: ContentDeps = {
    fetchPointer: async () => {
      const { data, error } = await supabase.rpc('get_release_for_app', { supported_schema: 1 });
      if (error) throw error;
      const row = data?.[0];
      return row
        ? { version: row.version, storagePath: row.storage_path, sha256: row.file_sha256 }
        : null;
    },
    download: async (path) => {
      const res = await fetch(`${url}/storage/v1/object/public/content-releases/${path}`);
      if (!res.ok) throw new Error(String(res.status));
      return await res.text();
    },
    sha256: async (t) => createHash('sha256').update(t, 'utf8').digest('hex'),
    load: async () => stored,
    save: async (r) => {
      stored = r;
    },
    remove: async () => {
      stored = null;
    },
    report: (m) => reports.push(m),
  };
  const first = await syncContent(deps);
  const second = await syncContent(deps);
  console.log(
    JSON.stringify(
      {
        firstOpen: first.status,
        release: first.bundle?.release,
        units: first.bundle?.units.map((u) => `${u.title} (${u.lessons.length} lessons)`),
        secondOpen: second.status,
        reports,
      },
      null,
      2,
    ),
  );
  if (first.status !== 'updated' || second.status !== 'up_to_date' || reports.length)
    process.exit(1);
}

void main();
