/** Makes stable content IDs: a slug of the title plus 4 random characters ("what-gst-is-k3v9"). */
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

export function slugify(title: string): string {
  const slug = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
  return slug || 'item';
}

/** `random` is injectable so tests are repeatable. */
export function newContentId(title: string, random: () => number = Math.random): string {
  let suffix = '';
  for (let i = 0; i < 4; i++) suffix += ALPHABET[Math.floor(random() * ALPHABET.length)];
  return `${slugify(title)}-${suffix}`;
}
