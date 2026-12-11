import { Text, type TextProps } from 'react-native';

import { useTheme } from '@/design/theme';
import { maxFontScale, type as typeScale } from '@/design/tokens';
import type { Palette } from '@/design/tokens';

type Variant = keyof typeof typeScale;

type AppTextProps = TextProps & {
  variant?: Variant;
  /** Headline font for titles and buttons; body font otherwise. */
  weight?: 'headline' | 'body';
  color?: keyof Palette;
  align?: 'left' | 'center' | 'right';
};

const headlineVariants: readonly Variant[] = ['title', 'display', 'hero', 'button'];

/** The only text component screens use, so font, size and colour always come from tokens. */
export function AppText({
  variant = 'body',
  weight,
  color = 'text',
  align,
  style,
  ...rest
}: AppTextProps) {
  const { brand, colors } = useTheme();
  const scale = typeScale[variant];
  const family =
    (weight ?? (headlineVariants.includes(variant) ? 'headline' : 'body')) === 'headline'
      ? brand.fonts.headline
      : brand.fonts.body;

  return (
    <Text
      maxFontSizeMultiplier={maxFontScale}
      style={[
        {
          fontFamily: family,
          fontSize: scale.size,
          lineHeight: scale.lineHeight,
          color: colors[color],
          textAlign: align,
        },
        style,
      ]}
      {...rest}
    />
  );
}
