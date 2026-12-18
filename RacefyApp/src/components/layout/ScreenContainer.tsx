import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView, Edge } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../hooks/useTheme';
import { withAlpha } from '../../theme';

interface ScreenContainerProps {
  children: React.ReactNode;
  edges?: Edge[];
  style?: ViewStyle;
  /**
   * Off for screens that pin an opaque element over the page — a sticky tab bar
   * painted in `colors.background` cannot reproduce the gradient underneath it,
   * so it reads as a flat lighter patch. The "Racefy v2" design has no glow on
   * those screens either.
   */
  glow?: boolean;
}

export function ScreenContainer({
  children,
  edges = ['top', 'bottom'],
  style,
  glow = true,
}: ScreenContainerProps) {
  const { colors, isDark } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {glow && (
        <>
          {/* Top-left emerald glow */}
          <LinearGradient
            colors={
              isDark
                ? [withAlpha(colors.primary, 0.12), 'transparent']
                : [withAlpha(colors.primary, 0.08), 'transparent']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 0.7, y: 0.5 }}
            style={styles.glowTopLeft}
          />
          {/* Bottom-right blue glow */}
          <LinearGradient
            colors={
              isDark
                ? ['transparent', withAlpha(colors.info, 0.08)]
                : ['transparent', withAlpha(colors.info, 0.06)]
            }
            start={{ x: 0.3, y: 0.5 }}
            end={{ x: 1, y: 1 }}
            style={styles.glowBottomRight}
          />
        </>
      )}
      <SafeAreaView style={[styles.container, style]} edges={edges}>
        {children}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  glowTopLeft: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
  glowBottomRight: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
});
