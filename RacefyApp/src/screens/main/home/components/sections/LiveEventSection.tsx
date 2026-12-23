import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { ImageBackground } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../../../hooks/useTheme';
import { spacing, fontSize, borderRadius, withAlpha } from '../../../../../theme';
import type { HomeSection } from '../../../../../types/api';
import { pickEventCoverUrl } from '../../../../../components/event/eventFormat';
import { Text } from '../../../../../components/ui/Text';

interface LiveEventSectionProps {
  section: HomeSection;
  onPress?: () => void;
  onEventPress?: (eventId: number) => void;
}

/**
 * Live Event section component.
 * Shows a single live event that is currently happening.
 */
export function LiveEventSection({ section, onPress, onEventPress }: LiveEventSectionProps) {
  const { colors } = useTheme();
  const event = section.event;
  const onLive = colors.onPrimary;

  if (!event) {
    return null;
  }

  const handlePress = () => {
    if (onEventPress) {
      onEventPress(event.id);
    } else {
      onPress?.();
    }
  };

  return (
    <TouchableOpacity style={styles.container} onPress={handlePress} activeOpacity={0.9}>
      <ImageBackground
        source={{ uri: pickEventCoverUrl(event) ?? undefined }}
        style={[styles.imageBackground, { backgroundColor: colors.error }]}
        imageStyle={styles.image}
        contentFit="cover"
        cachePolicy="memory-disk"
      >
        <View style={[styles.overlay, { backgroundColor: withAlpha(colors.error, 0.85) }]}>
          <View style={styles.liveIndicator}>
            <View style={[styles.liveDot, { backgroundColor: onLive }]} />
            <Text style={[styles.liveText, { color: onLive }]}>NA ŻYWO</Text>
          </View>

          <View style={styles.content}>
            <Text style={[styles.sectionTitle, { color: withAlpha(onLive, 0.8) }]}>
              {section.title}
            </Text>
            <Text style={[styles.eventTitle, { color: onLive }]} numberOfLines={2}>
              {event.title}
            </Text>

            {section.message && (
              <Text style={[styles.message, { color: withAlpha(onLive, 0.9) }]} numberOfLines={2}>
                {section.message}
              </Text>
            )}

            <View style={styles.meta}>
              {event.participants_count !== undefined && (
                <View style={styles.metaItem}>
                  <Ionicons name="people" size={14} color={withAlpha(onLive, 0.9)} />
                  <Text style={[styles.metaText, { color: withAlpha(onLive, 0.9) }]}>
                    {event.participants_count} uczestników
                  </Text>
                </View>
              )}
              {event.location && (
                <View style={styles.metaItem}>
                  <Ionicons name="location" size={14} color={withAlpha(onLive, 0.9)} />
                  <Text
                    style={[styles.metaText, { color: withAlpha(onLive, 0.9) }]}
                    numberOfLines={1}
                  >
                    {event.location}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {section.cta && (
            <View style={[styles.ctaButton, { backgroundColor: onLive }]}>
              <Text style={[styles.ctaText, { color: colors.error }]}>{section.cta}</Text>
              <Ionicons name="arrow-forward" size={16} color={colors.error} />
            </View>
          )}
        </View>
      </ImageBackground>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.lg,
    marginBottom: spacing.lg,
    overflow: 'hidden',
    height: 180,
  },
  imageBackground: {
    flex: 1,
  },
  image: {
    borderRadius: borderRadius.lg,
    opacity: 0.3,
  },
  overlay: {
    flex: 1,
    padding: spacing.lg,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  liveText: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    letterSpacing: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: fontSize.xs,
    fontWeight: '500',
  },
  eventTitle: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  message: {
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
  },
  meta: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.sm,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  metaText: {
    fontSize: fontSize.xs,
    fontWeight: '500',
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    gap: spacing.xs,
  },
  ctaText: {
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
});
