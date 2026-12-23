import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '../../hooks/useTheme';
import { useUnits } from '../../hooks/useUnits';
import { spacing, fontSize, type ThemeColors } from '../../theme';
import { Card } from '../ui';
import type { ComplianceData } from '../../types/api';
import { Text } from '../ui/Text';

interface Props {
  compliance: ComplianceData;
}

function getRingColor(percentage: number, colors: ThemeColors): string {
  if (percentage >= 90) return colors.success;
  if (percentage >= 70) return colors.info;
  if (percentage >= 40) return colors.warning;
  return colors.error;
}

function ComplianceRing({
  percentage,
  completedLabel,
  suggestedLabel,
  title,
}: {
  percentage: number;
  completedLabel: string;
  suggestedLabel: string;
  title: string;
}) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const ringColor = getRingColor(percentage, colors);

  const size = 80;
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = Math.min(100, Math.max(0, percentage));
  const strokeDashoffset = circumference - (circumference * clampedPct) / 100;

  return (
    <View style={styles.ringContainer}>
      <View style={styles.svgWrapper}>
        <Svg width={size} height={size}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={colors.border}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={ringColor}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </Svg>
        <View style={styles.percentageOverlay}>
          <Text style={[styles.percentageText, { color: ringColor }]}>
            {Math.round(clampedPct)}%
          </Text>
        </View>
      </View>
      <Text style={[styles.ringSubtext, { color: colors.textSecondary }]}>
        {completedLabel} {t('training.feedback.compliance.of')} {suggestedLabel}
      </Text>
      <Text style={[styles.ringLabel, { color: colors.textPrimary }]}>{title}</Text>
    </View>
  );
}

export function ComplianceRings({ compliance }: Props) {
  const { t } = useTranslation();
  const { formatDistanceFromKmRounded, getDistanceValueFromKm } = useUnits();

  return (
    <Card style={styles.card}>
      <Text style={styles.hidden}>{/* Section title handled by parent */}</Text>
      <View style={styles.ringsRow}>
        <ComplianceRing
          percentage={compliance.sessions.percentage}
          completedLabel={String(compliance.sessions.completed)}
          suggestedLabel={String(compliance.sessions.suggested)}
          title={t('training.feedback.compliance.sessions')}
        />
        <ComplianceRing
          percentage={compliance.distance.percentage}
          completedLabel={`${getDistanceValueFromKm(compliance.distance.completed_km).toFixed(1)}`}
          suggestedLabel={formatDistanceFromKmRounded(compliance.distance.suggested_km)}
          title={t('training.feedback.compliance.distance')}
        />
        <ComplianceRing
          percentage={compliance.duration.percentage}
          completedLabel={compliance.duration.completed_formatted}
          suggestedLabel={compliance.duration.suggested_formatted}
          title={t('training.feedback.compliance.duration')}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.lg,
  },
  hidden: {
    height: 0,
  },
  ringsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  ringContainer: {
    alignItems: 'center',
    flex: 1,
  },
  svgWrapper: {
    position: 'relative',
    marginBottom: spacing.xs,
  },
  percentageOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  percentageText: {
    fontSize: fontSize.md,
    fontWeight: '700',
  },
  ringSubtext: {
    fontSize: fontSize.xs,
    textAlign: 'center',
    marginBottom: 2,
  },
  ringLabel: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    textAlign: 'center',
  },
});
