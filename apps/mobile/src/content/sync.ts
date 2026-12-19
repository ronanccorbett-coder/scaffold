/**
 * Keeping lessons on the phone (plan: "the app validates and caches the last
 * good bundle"). The rules, in order:
 *
 * 1. Lessons on the phone are only replaced by a release that downloaded in
 *    full, matches the fingerprint (SHA-256) the server published, and passes
 *    every content rule. Anything else is thrown away and the old lessons stay.
 * 2. Offline, or the server's down? Keep what's on the phone.
 * 3. The server's "current release" pointer is the truth, including going
 *    BACK to an older release (a rollback).
 * 4. What's stored on the phone is re-checked on every load, so a damaged
 *    copy is never shown.
 *
 * Everything outside the phone (network, storage, hashing) is passed in, so
 * every failure can be tested without a phone or a server.
 */
import { parseReleaseBundle, type ReleaseBundle } from '@scaffold/content-schema';

/** What the server says the app should be using (get_release_for_app). */
export type ReleasePointer = { version: number; storagePath: string; sha256: string };

/** What's stored on the phone: the exact downloaded text, plus how to check it. */
export type CachedRelease = { version: number; sha256: string; text: string };

export type ContentDeps = {
  /** Null means nothing has ever been published. Throws if the server can't be reached. */
  fetchPointer: () => Promise<ReleasePointer | null>;
  /** Downloads the release file's text. Throws on network errors. */
  download: (storagePath: string) => Promise<string>;
  sha256: (text: string) => Promise<string>;
  load: () => Promise<CachedRelease | null>;
  save: (release: CachedRelease) => Promise<void>;
  remove: () => Promise<void>;
  /** For error tracking. Never given personal data. */
  report: (message: string) => void;
};

export type SyncStatus =
  | 'up_to_date' // the phone already has the current release
  | 'updated' // a new (or rolled-back) release was downloaded and checked
  | 'offline' // couldn't reach the server; kept what's on the phone
  | 'rejected' // the download was damaged or invalid; kept what's on the phone
  | 'none_published'; // nothing published yet

export type SyncResult = { status: SyncStatus; bundle: ReleaseBundle | null };

/** The lessons stored on the phone, if they're intact. A damaged copy is deleted. */
export async function loadCachedBundle(deps: ContentDeps): Promise<ReleaseBundle | null> {
  const cached = await readCache(deps);
  return cached?.bundle ?? null;
}

async function readCache(
  deps: ContentDeps,
): Promise<{ release: CachedRelease; bundle: ReleaseBundle } | null> {
  let release: CachedRelease | null;
  try {
    release = await deps.load();
  } catch {
    release = null;
  }
  if (!release) return null;
  const ok =
    (await deps.sha256(release.text)) === release.sha256 &&
    parseReleaseBundle(release.text, release.version);
  if (ok && ok.ok) return { release, bundle: ok.bundle };
  deps.report(`Stored lessons were damaged (release ${release.version}); discarded`);
  await deps.remove().catch(() => undefined);
  return null;
}

export async function syncContent(deps: ContentDeps): Promise<SyncResult> {
  const cached = await readCache(deps);
  const keep = (status: SyncStatus): SyncResult => ({ status, bundle: cached?.bundle ?? null });

  let pointer: ReleasePointer | null;
  try {
    pointer = await deps.fetchPointer();
  } catch {
    return keep('offline');
  }
  // Nothing published. Releases can't be deleted, so this only happens before
  // the first publish. If the phone somehow has lessons, keep them anyway.
  if (!pointer) return keep(cached ? 'up_to_date' : 'none_published');

  if (
    cached &&
    cached.release.version === pointer.version &&
    cached.release.sha256 === pointer.sha256
  ) {
    return keep('up_to_date');
  }

  let text: string;
  try {
    text = await deps.download(pointer.storagePath);
  } catch {
    return keep('offline');
  }

  const hash = await deps.sha256(text);
  if (hash !== pointer.sha256) {
    deps.report(
      `Release ${pointer.version} download didn't match its fingerprint; kept the old lessons`,
    );
    return keep('rejected');
  }
  const parsed = parseReleaseBundle(text, pointer.version);
  if (!parsed.ok) {
    deps.report(
      `Release ${pointer.version} failed checks (${parsed.reason}); kept the old lessons`,
    );
    return keep('rejected');
  }

  try {
    await deps.save({ version: pointer.version, sha256: hash, text });
  } catch {
    // Couldn't store it (phone full?). Use it for now; we'll download again next time.
    deps.report(`Couldn't store release ${pointer.version}`);
  }
  return { status: 'updated', bundle: parsed.bundle };
}
