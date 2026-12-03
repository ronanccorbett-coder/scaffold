import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/design/theme';
import { radius, space } from '@/design/tokens';

import { AppText } from './AppText';

type PlaceholderTileProps = {
  /** The name of the art that will go here, e.g. "Streak flame" or "Jetski". */
  name: string;
  size: number;
};

/**
 * The honest stand-in for illustrated art that hasn't arrived yet (addendum D.3):
 * a solid rounded brand-colour tile with the item's name. Never replace this with
 * generated or stock art; swap it for the illustrator's file.
 */
export function PlaceholderTile({ name, size }: PlaceholderTileProps) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={name}
      style={[styles.tile, { width: size, height: size, backgroundColor: colors.placeholder }]}
    >
      <AppText variant="caption" weight="headline" color="onPlaceholder" align="center">
        {name}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.sm,
  },
});
