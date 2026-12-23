import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../hooks/useTheme';
import { fontSize, spacing } from '../../theme';
import { Text } from '../ui/Text';

interface Props {
  height: number;
  /** Icon only, for thumbnails too small for a label. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Stands where a route map will be while the API is still generating it. */
export function RouteMapPlaceholder({ height, compact = false, style }: Props) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <View
      style={[styles.container, { height, backgroundColor: colors.background }, style]}
      accessible
      accessibilityLabel={t('activityCard.mapGenerating')}
    >
      <Ionicons name="map-outline" size={compact ? 24 : 32} color={colors.textMuted} />
      {!compact && (
        <Text style={[styles.label, { color: colors.textSecondary }]}>
          {t('activityCard.mapGenerating')}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: '500',
  },
});
