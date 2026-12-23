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

interface FriendEventsSectionProps {
  section: HomeSection;
  onPress?: () => void;
  onEventPress?: (eventId: number) => void;
}

/**
 * Format date compactly
 */
/**
 * Single event card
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
    <TouchableOpacity
      style={[styles.eventCard, { backgroundColor: colors.cardBackground }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {event.cover_image_url ? (
        <ImageBackground
          source={{ uri: pickEventCoverUrl(event) ?? undefined }}
          style={styles.eventImage}
          imageStyle={styles.eventImageStyle}
          contentFit="cover"
          cachePolicy="memory-disk"
        >
          <View style={styles.imageOverlay} />
        </ImageBackground>
      ) : (
        <View style={[styles.eventImage, { backgroundColor: colors.primary + '30' }]}>
          <Ionicons name="calendar" size={24} color={colors.primary} />
        </View>
      )}
      <View style={styles.eventContent}>
        <Text style={[styles.eventTitle, { color: colors.textPrimary }]} numberOfLines={2}>
          {event.title}
        </Text>
        <View style={styles.metaRow}>
          {event.start_date && (
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={12} color={colors.textSecondary} />
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                {formatShortDate(event.start_date)}
              </Text>
            </View>
          )}
          {event.participants_count !== undefined && (
            <View style={styles.metaItem}>
              <Ionicons name="people-outline" size={12} color={colors.textSecondary} />
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                {event.participants_count}
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

/**
 * Friend Events section component.
 * Shows events that friends are participating in.
 */
export function FriendEventsSection({ section, onPress, onEventPress }: FriendEventsSectionProps) {
  const { colors } = useTheme();

  const events = section.events || [];

  if (events.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={[styles.iconContainer, { backgroundColor: colors.info + '20' }]}>
          <Ionicons name="people" size={24} color={colors.info} />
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
    width: componentSize.cardWidth,
    marginRight: spacing.md,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  eventImage: {
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventImageStyle: {
    borderTopLeftRadius: borderRadius.md,
    borderTopRightRadius: borderRadius.md,
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  eventContent: {
    padding: spacing.md,
  },
  eventTitle: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: fontSize.xs,
  },
});
