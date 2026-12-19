/**
 * A release bundle: the file the app downloads (built by prepare_release in
 * the content migration). The app checks every bundle with this before using
 * it, and keeps its last good one if anything is wrong.
 */
import { SCHEMA_VERSION, type Lesson, type Unit } from './schema';
import { validateUnit } from './validate';

/** The newest content format this code understands. */
export const SUPPORTED_SCHEMA_VERSION = SCHEMA_VERSION;

export type ReleaseBundle = { schemaVersion: number; release: number; units: Unit[] };

export type BundleResult = { ok: true; bundle: ReleaseBundle } | { ok: false; reason: string };

/**
 * Parses and checks a downloaded bundle. `expectedRelease` is the number the
 * server said it would be, so a stale or swapped file is caught too.
 * Never throws. Any bad unit rejects the whole bundle: half a release is worse
 * than the previous whole one.
 */
export function parseReleaseBundle(text: string, expectedRelease: number): BundleResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'not valid JSON' };
  }
  if (!data || typeof data !== 'object') return { ok: false, reason: 'not an object' };
  const raw = data as Record<string, unknown>;
  if (typeof raw.schemaVersion !== 'number' || raw.schemaVersion > SUPPORTED_SCHEMA_VERSION) {
    return { ok: false, reason: `unsupported schemaVersion ${String(raw.schemaVersion)}` };
  }
  if (raw.release !== expectedRelease) {
    return { ok: false, reason: `expected release ${expectedRelease}, got ${String(raw.release)}` };
  }
  if (!Array.isArray(raw.units)) return { ok: false, reason: 'units is not a list' };

  const units: Unit[] = [];
  for (const [i, u] of raw.units.entries()) {
    const result = validateUnit(u);
    if (!result.ok) {
      const first = result.problems[0]!;
      return { ok: false, reason: `unit ${i + 1}: ${first.where}: ${first.message}` };
    }
    units.push(result.unit);
  }
  return {
    ok: true,
    bundle: { schemaVersion: raw.schemaVersion, release: expectedRelease, units },
  };
}

/** Finds a lesson (and its unit) by ID. */
export function findLesson(
  bundle: ReleaseBundle | null,
  lessonId: string,
): { unit: Unit; lesson: Lesson; index: number } | null {
  for (const unit of bundle?.units ?? []) {
    const index = unit.lessons.findIndex((l) => l.id === lessonId);
    if (index !== -1) return { unit, lesson: unit.lessons[index]!, index };
  }
  return null;
}
