/**
 * Expo Router turns every file in src/app into a screen and bundles it into the
 * app. A test file there drags test-only tools into the phone build and breaks
 * it, so tests must live in apps/mobile/tests instead.
 */
import { readdirSync } from 'fs';
import { join, relative } from 'path';

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full) : [full];
  });
}

it('keeps test files out of src/app (the routes folder)', () => {
  const routesDir = join(__dirname, '..', 'src', 'app');
  const offenders = listFiles(routesDir)
    .filter((file) => /\.(test|spec)\.[jt]sx?$/.test(file))
    .map((file) => relative(routesDir, file));
  expect(offenders).toEqual([]);
});
