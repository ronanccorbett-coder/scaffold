import { contrastRatio, MIN_CONTRAST } from '@scaffold/shared';

import { brand, contrastPairs, type ColorMode, type Palette } from './tokens';

const modes: ColorMode[] = ['light', 'dark'];

describe('design token contrast (WCAG AA)', () => {
  for (const mode of modes) {
    const palette: Palette = brand.palettes[mode];
    describe(`${brand.name} / ${mode}`, () => {
      it.each(contrastPairs.map((p) => [p.fg, p.bg, p.level] as const))(
        '%s on %s meets %s contrast',
        (fg, bg, level) => {
          const ratio = contrastRatio(palette[fg], palette[bg]);
          if (ratio < MIN_CONTRAST[level]) {
            throw new Error(
              `${palette[fg]} on ${palette[bg]} is ${ratio.toFixed(2)}:1, needs ${MIN_CONTRAST[level]}:1`,
            );
          }
        },
      );
    });
  }
});
