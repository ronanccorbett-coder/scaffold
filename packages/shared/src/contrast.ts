/**
 * WCAG 2.x colour-contrast maths.
 *
 * Used by the design-token contrast test (CI fails if any text/background pair
 * drops below the minimum) and, later, by the admin panel.
 * Spec: https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio
 */

/** Minimum ratios from WCAG AA. */
export const MIN_CONTRAST = {
  /** Normal body text. */
  body: 4.5,
  /** Large or bold text, button labels and meaningful icons. */
  large: 3,
} as const;

export type ContrastLevel = keyof typeof MIN_CONTRAST;

const HEX = /^#([0-9a-f]{6})$/i;

/** Parses `#RRGGBB` into 0–255 channels. Throws on anything else so typos fail loudly. */
export function parseHex(hex: string): [number, number, number] {
  const match = HEX.exec(hex);
  if (!match?.[1]) {
    throw new Error(`Expected a colour like #1B1F24, got "${hex}"`);
  }
  const n = parseInt(match[1], 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

function channelToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Relative luminance, 0 (black) to 1 (white). */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map(channelToLinear) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contrast ratio between two colours, from 1 (identical) to 21 (black on white). */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [light, dark] = la > lb ? [la, lb] : [lb, la];
  return (light + 0.05) / (dark + 0.05);
}

export function meetsContrast(fg: string, bg: string, level: ContrastLevel): boolean {
  return contrastRatio(fg, bg) >= MIN_CONTRAST[level];
}
