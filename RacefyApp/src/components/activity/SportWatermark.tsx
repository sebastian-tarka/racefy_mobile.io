import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { getSportIcon } from '../../utils/sportIcon';

const SIZE = 190;

/**
 * Large faded sport icon bleeding off the right edge of a header. Purely
 * decorative: put it first in a parent with `overflow: 'hidden'`, so the
 * content draws over it.
 */
export function SportWatermark({ sport }: { sport?: string }) {
  const { colors, isDark } = useTheme();

  return (
    <View
      style={styles.container}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Ionicons
        name={getSportIcon(sport)}
        size={SIZE}
        color={colors.primary}
        // The same alpha reads much weaker on a white card than on a dark one.
        style={{ opacity: isDark ? 0.16 : 0.1 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: -SIZE / 6,
    justifyContent: 'center',
  },
});
