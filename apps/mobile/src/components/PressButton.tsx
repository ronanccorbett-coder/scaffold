import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/design/theme';
import { border, button, radius, space } from '@/design/tokens';
import type { Palette } from '@/design/tokens';

import { AppText } from './AppText';

export type PressButtonVariant = 'primary' | 'secondary' | 'correct' | 'incorrect';

type PressButtonProps = {
  label: string;
  onPress: () => void;
  variant?: PressButtonVariant;
  disabled?: boolean;
  /** Extra context for VoiceOver/TalkBack when the label alone isn't enough. */
  accessibilityHint?: string;
};

const roles: Record<
  PressButtonVariant,
  { face: keyof Palette; lip: keyof Palette; label: keyof Palette }
> = {
  primary: { face: 'primary', lip: 'primaryLip', label: 'onPrimary' },
  secondary: { face: 'secondary', lip: 'secondaryLip', label: 'onSecondary' },
  correct: { face: 'correct', lip: 'correctLip', label: 'onCorrect' },
  incorrect: { face: 'incorrect', lip: 'incorrectLip', label: 'onIncorrect' },
};

/**
 * Chunky full-width 3D-press button (addendum D.1): a solid face on a darker
 * bottom lip that collapses when pressed. The press is an instant position
 * change, not an animation, so it's fine under Reduce Motion.
 */
export function PressButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  accessibilityHint,
}: PressButtonProps) {
  const { colors } = useTheme();
  const role = disabled
    ? { face: 'disabled' as const, lip: 'disabledLip' as const, label: 'onDisabled' as const }
    : roles[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={styles.wrapper}
    >
      {({ pressed }) => {
        const down = pressed && !disabled;
        return (
          <View
            style={[
              styles.lip,
              { backgroundColor: colors[role.lip], paddingTop: down ? button.lip : 0 },
            ]}
          >
            <View
              style={[
                styles.face,
                {
                  backgroundColor: colors[role.face],
                  marginBottom: down ? 0 : button.lip,
                  borderColor:
                    variant === 'secondary' && !disabled ? colors.border : colors[role.face],
                },
              ]}
            >
              <AppText variant="button" color={role.label} align="center">
                {label}
              </AppText>
            </View>
          </View>
        );
      }}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignSelf: 'stretch',
    minHeight: button.minHeight + button.lip,
  },
  lip: {
    borderRadius: radius.md,
  },
  face: {
    minHeight: button.minHeight,
    borderRadius: radius.md,
    borderWidth: border.width,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
