/**
 * The "lessons never vanish" tests (the pocketwise problems): corrupt
 * downloads, invalid content, offline, rollback, damaged storage, and a typo
 * fix that keeps the same IDs.
 */
import { createHash } from 'crypto';

import fixture from '../../../../tests/fixtures/content/valid-unit.json';

import {
  loadCachedBundle,
  syncContent,
  type CachedRelease,
  type ContentDeps,
  type ReleasePointer,
} from './sync';

const sha = (t: string) => createHash('sha256').update(t, 'utf8').digest('hex');

function release(version: number, title = fixture.title) {
  const text = JSON.stringify({
    schemaVersion: 1,
    release: version,
    units: [{ ...fixture, title }],
  });
  return { text, pointer: { version, storagePath: `releases/${version}.json`, sha256: sha(text) } };
}

/** A fake server + phone. `files` is what the storage bucket serves. */
function world(opts: {
  pointer?: ReleasePointer | null | 'offline';
  files?: Record<string, string | 'offline'>;
  stored?: CachedRelease | null;
}) {
  let stored = opts.stored ?? null;
  const reports: string[] = [];
  const downloads: string[] = [];
  const deps: ContentDeps = {
    fetchPointer: async () => {
      if (opts.pointer === 'offline') throw new Error('network');
      return opts.pointer ?? null;
    },
    download: async (path) => {
      downloads.push(path);
      const f = opts.files?.[path];
      if (f === undefined || f === 'offline') throw new Error('network');
      return f;
    },
    sha256: async (t) => sha(t),
    load: async () => stored,
    save: async (r) => {
      stored = r;
    },
    remove: async () => {
      stored = null;
    },
    report: (m) => reports.push(m),
  };
  return { deps, reports, downloads, stored: () => stored };
}

const asStored = (r: ReturnType<typeof release>): CachedRelease => ({
  version: r.pointer.version,
  sha256: r.pointer.sha256,
  text: r.text,
});

it('first open with nothing published: no lessons, no errors', async () => {
  const w = world({ pointer: null });
  expect(await syncContent(w.deps)).toEqual({ status: 'none_published', bundle: null });
  expect(w.reports).toEqual([]);
});

it('first publish: downloads, checks and stores it', async () => {
  const r1 = release(1);
  const w = world({ pointer: r1.pointer, files: { 'releases/1.json': r1.text } });
  const result = await syncContent(w.deps);
  expect(result.status).toBe('updated');
  expect(result.bundle?.release).toBe(1);
  expect(w.stored()).toEqual(asStored(r1));
});

it('already up to date: no download at all', async () => {
  const r1 = release(1);
  const w = world({ pointer: r1.pointer, stored: asStored(r1) });
  const result = await syncContent(w.deps);
  expect(result.status).toBe('up_to_date');
  expect(result.bundle?.release).toBe(1);
  expect(w.downloads).toEqual([]);
});

it('offline (server unreachable): keeps the lessons on the phone', async () => {
  const r1 = release(1);
  const w = world({ pointer: 'offline', stored: asStored(r1) });
  expect(await syncContent(w.deps)).toMatchObject({ status: 'offline', bundle: { release: 1 } });
});

it('download drops halfway: keeps the old lessons', async () => {
  const [r1, r2] = [release(1), release(2)];
  const w = world({
    pointer: r2.pointer,
    files: { 'releases/2.json': 'offline' },
    stored: asStored(r1),
  });
  expect(await syncContent(w.deps)).toMatchObject({ status: 'offline', bundle: { release: 1 } });
  expect(w.stored()).toEqual(asStored(r1));
});

it('corrupt or cut-off download (fingerprint mismatch): rejected, old lessons kept, reported', async () => {
  const [r1, r2] = [release(1), release(2)];
  const w = world({
    pointer: r2.pointer,
    files: { 'releases/2.json': r2.text.slice(0, -10) },
    stored: asStored(r1),
  });
  expect(await syncContent(w.deps)).toMatchObject({ status: 'rejected', bundle: { release: 1 } });
  expect(w.stored()).toEqual(asStored(r1));
  expect(w.reports[0]).toMatch(/fingerprint/);
});

it('a file that matches its fingerprint but breaks the content rules is rejected too', async () => {
  const r1 = release(1);
  const bad = JSON.stringify({
    schemaVersion: 1,
    release: 2,
    units: [{ ...fixture, lessons: [] }],
  });
  const w = world({
    pointer: { version: 2, storagePath: 'releases/2.json', sha256: sha(bad) },
    files: { 'releases/2.json': bad },
    stored: asStored(r1),
  });
  expect(await syncContent(w.deps)).toMatchObject({ status: 'rejected', bundle: { release: 1 } });
  expect(w.reports[0]).toMatch(/failed checks/);
});

it('the wrong file served at the path (e.g. release 1 for 2) is rejected', async () => {
  const [r1, r2] = [release(1), release(2)];
  const w = world({
    pointer: { ...r2.pointer, sha256: r1.pointer.sha256 },
    files: { 'releases/2.json': r1.text },
  });
  expect((await syncContent(w.deps)).status).toBe('rejected');
});

it('rollback: the server points back at an older release, and the phone follows', async () => {
  const [r1, r2] = [release(1, 'Old title'), release(2, 'New title')];
  const w = world({
    pointer: r1.pointer,
    files: { 'releases/1.json': r1.text },
    stored: asStored(r2),
  });
  const result = await syncContent(w.deps);
  expect(result.status).toBe('updated');
  expect(result.bundle?.units[0]!.title).toBe('Old title');
  expect(w.stored()?.version).toBe(1);
});

it('a typo fix keeps every lesson and card ID, so progress carries over', async () => {
  const [r1, r2] = [release(1, 'GST basicss'), release(2, 'GST basics')];
  const w = world({
    pointer: r2.pointer,
    files: { 'releases/2.json': r2.text },
    stored: asStored(r1),
  });
  const result = await syncContent(w.deps);
  const ids = (b: typeof result.bundle) =>
    b!.units.flatMap((u) => u.lessons.flatMap((l) => [l.id, ...l.exercises.map((e) => e.id)]));
  const before = await loadCachedBundle(world({ stored: asStored(r1) }).deps);
  expect(result.bundle!.units[0]!.title).toBe('GST basics');
  expect(ids(result.bundle)).toEqual(ids(before));
});

it('damaged storage on the phone is never shown, and is cleaned up', async () => {
  const r1 = release(1);
  const w = world({ stored: { ...asStored(r1), text: r1.text.replace('Fixture', 'Fxture') } });
  expect(await loadCachedBundle(w.deps)).toBeNull();
  expect(w.stored()).toBeNull();
  expect(w.reports[0]).toMatch(/damaged/);
});

it('damaged storage while offline: no lessons rather than broken ones', async () => {
  const w = world({ pointer: 'offline', stored: { version: 1, sha256: 'x', text: '{' } });
  expect(await syncContent(w.deps)).toEqual({ status: 'offline', bundle: null });
});

it("if the phone can't store a good release, it's still used now", async () => {
  const r1 = release(1);
  const w = world({ pointer: r1.pointer, files: { 'releases/1.json': r1.text } });
  w.deps.save = async () => {
    throw new Error('disk full');
  };
  expect((await syncContent(w.deps)).status).toBe('updated');
  expect(w.reports[0]).toMatch(/Couldn't store/);
});

it('reports never include personal data, only release numbers and reasons', async () => {
  const r2 = release(2);
  const w = world({ pointer: r2.pointer, files: { 'releases/2.json': 'garbage' } });
  await syncContent(w.deps);
  expect(w.reports.join(' ')).not.toMatch(/@|user|email/i);
});
