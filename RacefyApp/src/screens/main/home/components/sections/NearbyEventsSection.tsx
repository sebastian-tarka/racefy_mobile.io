import React from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { ImageBackground } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../../../hooks/useTheme';
import { spacing, fontSize, borderRadius, componentSize } from '../../../../../theme';
import type { HomeSection, HomeSectionEvent } from '../../../../../types/api';
import { pickEventCoverUrl } from '../../../../../components/event/eventFormat';
import { formatShortDate } from '../../../../../utils/formatters';
import { Text } from '../../../../../components/ui/Text';
import { HorizontalFade } from '../../../../../components/ui/HorizontalFade';

interface NearbyEventsSectionProps {
  section: HomeSection;
  onPress?: () => void;
  onEventPress?: (eventId: number) => void;
}

/**
 * Format date compactly
 */
/**
 * Single event card for horizontal scroll
 */
function EventCard({
  event,
  onPress,
  colors,
}: {
  event: HomeSectionEvent;
  onPress: () => void;
  colors: any;
}) {
  return (
    <TouchableOpacity style={styles.eventCard} onPress={onPress} activeOpacity={0.9}>
      <ImageBackground
        source={{ uri: pickEventCoverUrl(event) ?? undefined }}
        style={styles.eventImage}
        imageStyle={styles.eventImageStyle}
        contentFit="cover"
        cachePolicy="memory-disk"
      >
        <View style={styles.eventOverlay}>
          {event.start_date && (
            <View style={styles.dateBadge}>
              <Text style={styles.dateText}>{formatShortDate(event.start_date)}</Text>
            </View>
          )}
        </View>
      </ImageBackground>
      <View style={styles.eventContent}>
        <Text style={[styles.eventTitle, { color: colors.textPrimary }]} numberOfLines={2}>
          {event.title}
        </Text>
        {event.location && (
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={12} color={colors.textSecondary} />
            <Text style={[styles.locationText, { color: colors.textSecondary }]} numberOfLines={1}>
              {event.location}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

/**
 * Nearby Events section component.
 * Shows events near the user's location in a horizontal scroll.
 */
export function NearbyEventsSection({ section, onPress, onEventPress }: NearbyEventsSectionProps) {
  const { colors } = useTheme();

  const events = section.events || [];

  if (events.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={[styles.iconContainer, { backgroundColor: colors.success + '20' }]}>
          <Ionicons name="location" size={24} color={colors.success} />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{section.title}</Text>
          {section.message && (
            <Text style={[styles.message, { color: colors.textSecondary }]}>{section.message}</Text>
          )}
        </View>
        {section.cta && (
          <TouchableOpacity onPress={onPress}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>{section.cta}</Text>
          </TouchableOpacity>
        )}
      </View>

      <HorizontalFade>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onPress={() => onEventPress?.(event.id)}
              colors={colors}
            />
          ))}
        </ScrollView>
      </HorizontalFade>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: fontSize.md,
    fontWeight: '600',
  },
  message: {
    fontSize: fontSize.sm,
    marginTop: 2,
  },
  seeAll: {
    fontSize: fontSize.sm,
    fontWeight: '500',
  },
  scrollContent: {
    paddingRight: spacing.lg,
  },
  eventCard: {
    width: componentSize.cardWidthSm,
    marginRight: spacing.md,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  eventImage: {
    height: 100,
    backgroundColor: '#1a1a2e',
  },
  eventImageStyle: {
    borderTopLeftRadius: borderRadius.md,
    borderTopRightRadius: borderRadius.md,
  },
  eventOverlay: {
    flex: 1,
    padding: spacing.sm,
  },
  dateBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  dateText: {
    color: '#ffffff',
    fontSize: fontSize.xs,
    fontWeight: '500',
  },
  eventContent: {
    padding: spacing.sm,
  },
  eventTitle: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    lineHeight: 18,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing.xs,
  },
  locationText: {
    fontSize: fontSize.xs,
    flex: 1,
  },
});
