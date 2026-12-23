import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../../../hooks/useTheme';
import { useUnits } from '../../../../../hooks/useUnits';
import { spacing, fontSize, borderRadius } from '../../../../../theme';
import type { HomeSection, HomeWeatherInfo } from '../../../../../types/api';
import { Text } from '../../../../../components/ui/Text';

interface WeatherInsightSectionProps {
  section: HomeSection;
  onPress?: () => void;
}

/**
 * Read the weather payload of a `weather_insight` section.
 *
 * The API puts it in `meta` (see docs/api/mobile/API_ENDPOINTS.md); the
 * top-level `weather` field is an older shape we still accept. Exported so the
 * primary CTA can tint its gradient from the same source.
 */
export function getSectionWeather(section?: HomeSection): HomeWeatherInfo | undefined {
  if (!section) return undefined;
  const meta = section.meta as HomeWeatherInfo | undefined;
  if (meta && (meta.temperature !== undefined || meta.condition !== undefined)) {
    // `weather` wins per-field so a backend sending both keeps its extras.
    return { ...meta, ...section.weather };
  }
  return section.weather;
}

/**
 * Map an OpenWeather `weather[0].main` value to an icon.
 *
 * Exact match on the documented enum — a substring check gives false hits
 * ('Drizzle' has no 'rain' in it, 'Squall' has no 'wind').
 */
const CONDITION_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  Clear: 'sunny',
  Clouds: 'cloudy',
  Rain: 'rainy',
  Drizzle: 'rainy',
  Thunderstorm: 'thunderstorm',
  Snow: 'snow',
  Mist: 'cloud-outline',
  Fog: 'cloud-outline',
  Haze: 'cloud-outline',
  Smoke: 'cloud-outline',
  Dust: 'cloud-outline',
  Sand: 'cloud-outline',
  Ash: 'cloud-outline',
  Squall: 'flag',
  Tornado: 'thunderstorm',
};

function getWeatherIcon(condition?: string): keyof typeof Ionicons.glyphMap {
  if (!condition) return 'partly-sunny';
  return CONDITION_ICONS[condition] ?? 'partly-sunny';
}

/**
 * Get background color based on weather suitability for outdoor activities.
 */
function getWeatherColor(colors: any, isGoodForOutdoor?: boolean): string {
  if (isGoodForOutdoor === true) {
    return colors.success + '15';
  }
  if (isGoodForOutdoor === false) {
    return colors.warning + '15';
  }
  return colors.info + '15';
}

/**
 * Weather Insight section component.
 * Shows current weather conditions with activity recommendations.
 * Helps users decide if it's a good time for outdoor activities.
 */
export function WeatherInsightSection({ section, onPress }: WeatherInsightSectionProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { formatTemperature } = useUnits();

  const weather = getSectionWeather(section);
  const bgColor = getWeatherColor(colors, weather?.is_good_for_outdoor);
  const iconColor = weather?.is_good_for_outdoor
    ? colors.success
    : weather?.is_good_for_outdoor === false
      ? colors.warning
      : colors.info;

  const temperature = weather?.temperature;
  const feelsLike = weather?.feels_like;

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: bgColor }]}
      onPress={onPress}
      activeOpacity={0.8}
      disabled={!onPress}
    >
      <View style={styles.content}>
        <View style={[styles.iconContainer, { backgroundColor: iconColor + '30' }]}>
          <Ionicons name={getWeatherIcon(weather?.condition)} size={28} color={iconColor} />
        </View>
        <View style={styles.textContainer}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{section.title}</Text>
          {temperature !== undefined && (
            <View style={styles.tempRow}>
              <Text style={[styles.temperature, { color: colors.textPrimary }]}>
                {formatTemperature(temperature)}
              </Text>
              {feelsLike !== undefined && feelsLike !== null && feelsLike !== temperature && (
                <Text style={[styles.feelsLike, { color: colors.textSecondary }]}>
                  {t('home.weather.feelsLike', { value: formatTemperature(feelsLike) })}
                </Text>
              )}
            </View>
          )}
          {section.message && (
            <Text style={[styles.message, { color: colors.textSecondary }]} numberOfLines={2}>
              {section.message}
            </Text>
          )}
        </View>
        {section.cta && <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />}
      </View>

      {weather?.recommendation && (
        <View style={[styles.recommendationContainer, { borderTopColor: colors.border }]}>
          <Ionicons name="fitness" size={16} color={iconColor} />
          <Text style={[styles.recommendation, { color: colors.textSecondary }]}>
            {weather.recommendation}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.lg,
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: fontSize.md,
    fontWeight: '600',
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  temperature: {
    fontSize: fontSize.xl,
    fontWeight: '700',
  },
  feelsLike: {
    fontSize: fontSize.sm,
  },
  message: {
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
    lineHeight: 18,
  },
  recommendationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
  },
  recommendation: {
    flex: 1,
    fontSize: fontSize.sm,
  },
});
