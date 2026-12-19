/**
 * Design tokens: the ONLY place colours, spacing, radii, type sizes and icon
 * sizes are defined. Screens and components never hard-code style values.
 *
 * Brand: Hi-Vis Orange (addendum D.4, option A), picked by the owner on 2026-12-04.
 *
 * Every text/background pair the UI uses is listed in `contrastPairs`.
 * `apps/mobile/src/design/tokens.test.ts` checks each pair against WCAG AA in light and dark mode,
 * so CI fails if a colour change makes text hard to read in sunlight.
 */

export type ColorMode = 'light' | 'dark';

export type Palette = {
  /** Screen background. */
  base: string;
  /** Cards, sheets and grouped rows. */
  surface: string;
  /** Card and input borders. */
  border: string;
  /** Main text. */
  text: string;
  /** Secondary text (captions, hints). Still AA for body text. */
  textMuted: string;

  /** Primary 3D button: face, darker bottom lip, label. */
  primary: string;
  primaryLip: string;
  onPrimary: string;

  /** Secondary 3D button (outline style). */
  secondary: string;
  secondaryLip: string;
  onSecondary: string;

  /** Correct-answer feedback. Never shown by colour alone: always with a check icon and text. */
  correct: string;
  correctLip: string;
  onCorrect: string;
  correctSurface: string;
  correctText: string;

  /** Incorrect-answer feedback. Always with a cross icon and text. */
  incorrect: string;
  incorrectLip: string;
  onIncorrect: string;
  incorrectSurface: string;
  incorrectText: string;

  /** Locked or disabled: grey plus a lock icon. */
  disabled: string;
  disabledLip: string;
  onDisabled: string;

  /** Honest placeholder tile for art that hasn't arrived from the illustrator yet (addendum D.3). */
  placeholder: string;
  onPlaceholder: string;
};

export type Brand = {
  name: string;
  feel: string;
  fonts: {
    /** Font family names as registered with expo-font (see src/design/fonts.ts). */
    headline: string;
    body: string;
  };
  palettes: Record<ColorMode, Palette>;
};

// Feedback colours (addendum D.4). Not Duolingo's green/red.
const CHARCOAL = '#1B1F24';
const WHITE = '#FFFFFF';
const CORRECT = '#1E9E57';
const CORRECT_LIP = '#147A41';
const INCORRECT = '#D93A3A';
const INCORRECT_LIP = '#A82727';

const sharedLight = {
  text: CHARCOAL,
  textMuted: '#5A6069',
  border: '#DADCD8',
  secondary: WHITE,
  secondaryLip: '#C9CCC7',
  onSecondary: CHARCOAL,
  correct: CORRECT,
  correctLip: CORRECT_LIP,
  onCorrect: CHARCOAL,
  correctSurface: '#E3F5EA',
  correctText: '#14703C',
  incorrect: INCORRECT,
  incorrectLip: INCORRECT_LIP,
  onIncorrect: WHITE,
  incorrectSurface: '#FBE6E6',
  incorrectText: '#A82727',
  disabled: '#E2E3E0',
  disabledLip: '#C4C6C2',
  onDisabled: '#5A6069',
  onPrimary: CHARCOAL,
} as const;

const sharedDark = {
  text: '#F2F3F1',
  textMuted: '#B4B9C0',
  secondaryLip: '#0B0D10',
  onSecondary: '#F2F3F1',
  correct: CORRECT,
  correctLip: CORRECT_LIP,
  onCorrect: CHARCOAL,
  correctText: '#5FD394',
  incorrect: INCORRECT,
  incorrectLip: INCORRECT_LIP,
  onIncorrect: WHITE,
  incorrectText: '#FF8A8A',
  onDisabled: '#B4B9C0',
  onPrimary: CHARCOAL,
} as const;

export const brand: Brand = {
  name: 'Hi-Vis Orange',
  feel: 'Safety-gear energetic',
  fonts: { headline: 'Rubik_800ExtraBold', body: 'Rubik_500Medium' },
  palettes: {
    light: {
      ...sharedLight,
      base: WHITE,
      surface: '#F4F4F2',
      primary: '#FF7A1A',
      primaryLip: '#C85A06',
      placeholder: '#FF7A1A',
      onPlaceholder: CHARCOAL,
    },
    dark: {
      ...sharedDark,
      base: '#15181C',
      surface: '#22272E',
      border: '#353C45',
      secondary: '#22272E',
      primary: '#FF7A1A',
      primaryLip: '#C85A06',
      correctSurface: '#16301F',
      incorrectSurface: '#3A1C1C',
      disabled: '#2E343C',
      disabledLip: '#1C2025',
      placeholder: '#FF7A1A',
      onPlaceholder: CHARCOAL,
    },
  },
};

/** Every text-on-background pair the UI uses, with the WCAG level it must meet. */
export const contrastPairs: readonly {
  fg: keyof Palette;
  bg: keyof Palette;
  level: 'body' | 'large';
}[] = [
  { fg: 'text', bg: 'base', level: 'body' },
  { fg: 'text', bg: 'surface', level: 'body' },
  { fg: 'textMuted', bg: 'base', level: 'body' },
  { fg: 'textMuted', bg: 'surface', level: 'body' },
  { fg: 'onPrimary', bg: 'primary', level: 'large' },
  { fg: 'onSecondary', bg: 'secondary', level: 'large' },
  { fg: 'onCorrect', bg: 'correct', level: 'large' },
  { fg: 'onIncorrect', bg: 'incorrect', level: 'large' },
  { fg: 'correctText', bg: 'correctSurface', level: 'body' },
  { fg: 'incorrectText', bg: 'incorrectSurface', level: 'body' },
  { fg: 'text', bg: 'correctSurface', level: 'body' },
  { fg: 'text', bg: 'incorrectSurface', level: 'body' },
  { fg: 'onDisabled', bg: 'disabled', level: 'large' },
  { fg: 'onPlaceholder', bg: 'placeholder', level: 'large' },
];

/** Spacing scale in points. */
export const space = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

/** Corner radii (addendum D.1: big radii, 16–20). */
export const radius = {
  sm: 12,
  md: 16,
  lg: 20,
  pill: 999,
} as const;

/** Border widths: cards use a 2 pt border with a thicker bottom edge. */
export const border = {
  width: 2,
  bottomWidth: 4,
} as const;

/** 3D-press buttons: the lip collapses when pressed. */
export const button = {
  lip: 4,
  /** Minimum tap target (prompt §2): 56×56 pt. */
  minHeight: 56,
} as const;

/** Minimum tap target for anything tappable. */
export const minTapTarget = 56;

/** Type scale. Body text is never below 18 pt (prompt §2). */
export const type = {
  caption: { size: 18, lineHeight: 24 },
  body: { size: 18, lineHeight: 26 },
  bodyLarge: { size: 20, lineHeight: 28 },
  button: { size: 20, lineHeight: 24 },
  title: { size: 28, lineHeight: 34 },
  display: { size: 40, lineHeight: 46 },
  hero: { size: 64, lineHeight: 70 },
} as const;

/** Dynamic Type: support at least 1.3× (prompt §12); cap layouts that would break beyond this. */
export const maxFontScale = 1.6;

/** Phosphor icon sizes (Bold/Fill weights only, addendum D.3). */
export const iconSize = {
  sm: 24,
  md: 28,
  lg: 32,
  xl: 48,
} as const;

/** Animation durations in ms. Fast and bouncy; replaced by fades under Reduce Motion. */
export const motion = {
  fast: 120,
  normal: 220,
  /** Bouncy-but-quick spring for sheets, pops and slides (addendum D: "bouncy but fast feedback"). */
  spring: { damping: 15, stiffness: 260, mass: 0.7 },
  /** How far a wrong answer shakes, in points. */
  shake: 10,
} as const;
