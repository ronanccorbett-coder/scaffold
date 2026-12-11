import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTheme } from '@/design/theme';
import { space } from '@/design/tokens';

import { AppText } from './AppText';
import { PressButton } from './PressButton';
import { Screen } from './Screen';

type StatusScreenProps =
  | { kind: 'loading' }
  | {
      kind: 'error';
      message: string;
      onRetry: () => void;
      onSecondary?: { label: string; onPress: () => void };
    };

/** Full-screen loading or error state with a retry (prompt §12). */
export function StatusScreen(props: StatusScreenProps) {
  const { colors } = useTheme();
  if (props.kind === 'loading') {
    return (
      <Screen>
        <View style={styles.center} accessibilityLabel="Loading">
          <ActivityIndicator size="large" color={colors.text} />
        </View>
      </Screen>
    );
  }
  return (
    <Screen
      footer={
        <>
          <PressButton label="Try again" onPress={props.onRetry} />
          {props.onSecondary ? (
            <PressButton
              label={props.onSecondary.label}
              variant="secondary"
              onPress={props.onSecondary.onPress}
            />
          ) : null}
        </>
      }
    >
      <View style={styles.center}>
        <AppText variant="title" align="center" accessibilityRole="header">
          That didn&apos;t load
        </AppText>
        <AppText align="center" color="textMuted">
          {props.message}
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
});
