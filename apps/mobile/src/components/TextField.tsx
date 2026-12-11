import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useTheme } from '@/design/theme';
import {
  border,
  maxFontScale,
  minTapTarget,
  radius,
  space,
  type as typeScale,
} from '@/design/tokens';

import { AppText } from './AppText';

type TextFieldProps = Omit<TextInputProps, 'style'> & { label: string };

/** Big, high-contrast text input with a visible label. */
export function TextField({ label, ...input }: TextFieldProps) {
  const { colors, brand } = useTheme();
  return (
    <View style={styles.wrapper}>
      <AppText weight="headline">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        maxFontSizeMultiplier={maxFontScale}
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: colors.surface,
            borderColor: colors.border,
            fontFamily: brand.fonts.body,
            fontSize: typeScale.bodyLarge.size,
          },
        ]}
        {...input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: space.sm },
  input: {
    minHeight: minTapTarget,
    borderWidth: border.width,
    borderBottomWidth: border.bottomWidth,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
  },
});
