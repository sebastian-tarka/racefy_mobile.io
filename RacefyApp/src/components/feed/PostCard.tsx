import React from 'react';
import { Dimensions, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import { MediaGallery } from '../media/MediaGallery';
import { RoutePreview } from '../map/LeafletMap';
import { isRouteMapPending } from '../../utils/routeMap';
import { InteractionButton } from '../ui/InteractionButton';
import { useTheme } from '../../hooks/useTheme';
import { useUnits } from '../../hooks/useUnits';
import { fixStorageUrl } from '../../config/api';
import { pickRouteMapUrl } from '../../utils/imageVariants';
import { borderRadius, fontSize, spacing } from '../../theme';
import { logger } from '../../services/logger';
import { formatDuration } from '../../utils/formatDuration';
import { getSportIcon } from '../../utils/sportIcon';
import { mergeActivityPhotos, mergeActivityVideos } from '../../utils/activityMedia';
import type { Post } from '../../types/api';
import {
  hasStrengthSession,
  isAutoStrengthText,
  StrengthMetricStrip,
  strengthMetrics,
  StrengthSetMosaic,
} from '../strength';
import { formatDate, formatTimeAgo } from '../../utils/dateFormat';
import { paceSeconds } from '../../utils/movingTime';
import { Text } from '../ui/Text';

interface PostCardProps {
  post: Post;
  onPress?: () => void;
  /** Notifies parent after a like has been confirmed by the server */
  onLikeChange?: (isLiked: boolean, likesCount: number) => void;
  /** Notifies parent after a boost has been confirmed by the server */
  onBoostChange?: (isBoosted: boolean, boostsCount: number) => void;
  onComment?: () => void;
  onUserPress?: () => void;
  onMenuPress?: () => void;
  onActivityPress?: () => void;
  onEventPress?: () => void;
  isOwner?: boolean;
}

const { width: screenWidth } = Dimensions.get('window');

function PostCardBase({
  post,
  onPress,
  onLikeChange,
  onBoostChange,
  onComment,
  onUserPress,
  onMenuPress,
  onActivityPress,
  onEventPress,
  isOwner = false,
}: PostCardProps) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { formatDistance, formatPaceWithUnit, units } = useUnits();
  const strength =
    post.type === 'activity' && hasStrengthSession(post.activity?.strength_session)
      ? post.activity!.strength_session!
      : null;
  // The generated sets list (description_is_auto) is what the mosaic shows.
  const showContent =
    !!post.content &&
    !(strength && isAutoStrengthText(strength, post.content, post.activity?.description));
  const timeAgo = formatTimeAgo(post.created_at, { addSuffix: false });

  const getTypeConfig = () => {
    switch (post.type) {
      case 'activity':
        return {
          icon: 'fitness-outline' as const,
          label: t('feed.postTypes.activity'),
          color: colors.primary,
        };
      case 'event':
        return {
          icon: 'calendar-outline' as const,
          label: t('feed.postTypes.event'),
          color: colors.warning,
        };
      default:
        return null;
    }
  };

  const typeConfig = getTypeConfig();

  const renderTypeBadge = () => {
    if (!typeConfig) return null;
    return (
      <View style={[styles.typeBadge, { backgroundColor: typeConfig.color + '15' }]}>
        <Ionicons name={typeConfig.icon} size={12} color={typeConfig.color} />
        <Text style={[styles.typeBadgeText, { color: typeConfig.color }]}>{typeConfig.label}</Text>
      </View>
    );
  };

  const renderActivityPreview = () => {
    if (post.type !== 'activity' || !post.activity) return null;
    const activity = post.activity;

    // Check if activity has route map or SVG
    const mapPending = isRouteMapPending(activity);
    const hasRouteMap =
      mapPending || activity.route_preview_url || activity.route_map_url || activity.route_svg;

    return (
      <TouchableOpacity
        style={[
          styles.activityPreview,
          { backgroundColor: colors.background, borderColor: colors.borderLight },
        ]}
        onPress={onActivityPress}
        activeOpacity={0.7}
        disabled={!onActivityPress}
      >
        {/* Strength session: the set mosaic where a run shows its map */}
        {strength && !hasRouteMap && (
          <View style={styles.strengthMosaic}>
            <StrengthSetMosaic session={strength} />
          </View>
        )}

        {/* Route Map Preview */}
        {hasRouteMap && (
          <View style={styles.activityMapContainer}>
            <RoutePreview
              routePreviewUrl={fixStorageUrl(activity.route_preview_url)}
              routeMapUrl={fixStorageUrl(pickRouteMapUrl(activity))}
              routeSvg={activity.route_svg}
              pending={mapPending}
              trackData={activity.gps_track?.simplified_track}
              activityId={activity.id}
              height={150}
              backgroundColor={colors.background}
              showStartMarker={activity.gps_track?.show_start_marker ?? true}
              showFinishMarker={activity.gps_track?.show_finish_marker ?? true}
              startPoint={activity.gps_track?.start_point ?? null}
              finishPoint={activity.gps_track?.finish_point ?? null}
            />
          </View>
        )}

        <View style={styles.activityHeader}>
          <View style={[styles.sportBadge, { backgroundColor: colors.primary + '20' }]}>
            <Ionicons
              name={getSportIcon(activity.sport_type?.name)}
              size={18}
              color={colors.primary}
            />
          </View>
          <View style={styles.activityTitleContainer}>
            <Text style={[styles.activityTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {activity.title}
            </Text>
            <View style={styles.activitySubtitleRow}>
              <Text style={[styles.activitySport, { color: colors.textSecondary }]}>
                {activity.sport_type?.name || t('activityDetail.activity')}
              </Text>
              {/* Location display */}
              {activity.location?.location_name && (
                <>
                  <Text style={[styles.activitySport, { color: colors.textSecondary }]}> · </Text>
                  <Ionicons name="location-outline" size={12} color={colors.textSecondary} />
                  <Text
                    style={[styles.activitySport, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {activity.location.location_name}
                  </Text>
                </>
              )}
            </View>
          </View>
          {onActivityPress && (
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          )}
        </View>

        {strength ? (
          <View style={[styles.strengthStats, { borderTopColor: colors.borderLight }]}>
            <StrengthMetricStrip
              items={strengthMetrics(strength, activity.duration, {
                withVolume: true,
                formatDuration,
                t,
                locale: i18n.language,
                units,
              })}
            />
          </View>
        ) : (
          <View style={[styles.activityStats, { borderTopColor: colors.borderLight }]}>
            <View style={styles.activityStatItem}>
              <Ionicons name="navigate-outline" size={14} color={colors.textSecondary} />
              <Text style={[styles.activityStatValue, { color: colors.textPrimary }]}>
                {formatDistance(activity.distance)}
              </Text>
            </View>
            <View style={styles.activityStatItem}>
              <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
              <Text style={[styles.activityStatValue, { color: colors.textPrimary }]}>
                {formatDuration(activity.duration)}
              </Text>
            </View>
            <View style={styles.activityStatItem}>
              <Ionicons name="speedometer-outline" size={14} color={colors.textSecondary} />
              <Text style={[styles.activityStatValue, { color: colors.textPrimary }]}>
                {formatPaceWithUnit(activity.distance, paceSeconds(activity))}
              </Text>
            </View>
          </View>
        )}

        {/* Boost button for activity */}
        <View style={[styles.activityBoostContainer, { borderTopColor: colors.borderLight }]}>
          <InteractionButton
            variant="boost"
            targetType="activity"
            targetId={activity.id}
            count={activity.boosts_count || 0}
            isActive={activity.is_boosted || false}
            disabled={activity.is_owner || false}
            size="md"
            onChange={onBoostChange}
          />
        </View>
      </TouchableOpacity>
    );
  };

  const renderEventPreview = () => {
    if (post.type !== 'event' || !post.event) return null;
    const event = post.event;

    return (
      <TouchableOpacity
        style={[
          styles.eventPreview,
          { backgroundColor: colors.background, borderColor: colors.borderLight },
        ]}
        onPress={onEventPress}
        activeOpacity={0.7}
        disabled={!onEventPress}
      >
        <View style={styles.eventHeader}>
          <View style={[styles.eventDateBadge, { backgroundColor: colors.warning }]}>
            <Text style={[styles.eventDateDay, { color: colors.white }]}>
              {formatDate(event.starts_at, 'd')}
            </Text>
            <Text style={[styles.eventDateMonth, { color: colors.white }]}>
              {formatDate(event.starts_at, 'MMM')}
            </Text>
          </View>
          <View style={styles.eventInfo}>
            <Text style={[styles.eventTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {post.title || t('eventDetail.untitled')}
            </Text>
            <View style={styles.eventMeta}>
              <Ionicons name="location-outline" size={12} color={colors.textSecondary} />
              <Text
                style={[styles.eventLocation, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {event.location_name}
              </Text>
            </View>
            <View style={styles.eventTags}>
              {event.sport_type && (
                <View style={[styles.eventTag, { backgroundColor: colors.border }]}>
                  <Text style={[styles.eventTagText, { color: colors.textSecondary }]}>
                    {event.sport_type.name}
                  </Text>
                </View>
              )}
              <View style={[styles.eventTag, { backgroundColor: colors.primary + '15' }]}>
                <Text style={[styles.eventTagText, { color: colors.primary }]}>
                  {t(`difficulty.${event.difficulty}`)}
                </Text>
              </View>
            </View>
          </View>
          {onEventPress && <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />}
        </View>
      </TouchableOpacity>
    );
  };

  const renderMedia = () => {
    // Check for media, photos, or videos
    const hasMedia = post.media && post.media.length > 0;
    // Activity media lives on the activity now, with the post as a fallback.
    const photos = mergeActivityPhotos(post);
    const videos = mergeActivityVideos(post);
    const hasPhotos = photos.length > 0;
    const hasVideos = videos.length > 0;

    // Debug: Log post media data
    logger.debug('general', 'PostCard media check', {
      postId: post.id,
      hasMedia,
      hasPhotos,
      hasVideos,
      media: post.media,
      photos,
      videos,
    });

    if (!hasMedia && !hasPhotos && !hasVideos) return null;

    const mediaWidth = screenWidth - spacing.lg * 4;

    return <MediaGallery media={post.media} photos={photos} videos={videos} width={mediaWidth} />;
  };

  return (
    <Card style={styles.card}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.9} disabled={!onPress}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onUserPress} style={styles.userInfo} disabled={!onUserPress}>
            <Avatar
              uri={post.user?.avatar}
              variants={post.user?.avatar_variants}
              name={post.user?.name}
              size="md"
            />
            <View style={styles.userText}>
              <View style={styles.userNameRow}>
                <Text style={[styles.userName, { color: colors.textPrimary }]}>
                  {post.user?.name}
                </Text>
                {renderTypeBadge()}
              </View>
              <Text style={[styles.userHandle, { color: colors.textSecondary }]}>
                @{post.user?.username} · {timeAgo}
              </Text>
            </View>
          </TouchableOpacity>
          {isOwner && onMenuPress && (
            <TouchableOpacity onPress={onMenuPress} style={styles.menuButton}>
              <Ionicons name="ellipsis-horizontal" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {showContent && (
          <Text style={[styles.content, { color: colors.textPrimary }]}>{post.content}</Text>
        )}

        {renderActivityPreview()}
        {renderEventPreview()}

        {renderMedia()}
      </TouchableOpacity>

      <View style={[styles.actions, { borderTopColor: colors.borderLight }]}>
        <InteractionButton
          variant="like"
          targetType="post"
          targetId={post.id}
          count={post.likes_count}
          isActive={post.is_liked}
          disabled={isOwner}
          size="lg"
          onChange={onLikeChange}
          containerStyle={{ marginRight: spacing.xl, paddingHorizontal: 0 }}
        />

        <InteractionButton
          variant="comment"
          targetType="post"
          targetId={post.id}
          count={post.comments_count}
          size="lg"
          onPress={onComment}
          containerStyle={{ marginRight: spacing.xl, paddingHorizontal: 0 }}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userText: {
    marginLeft: spacing.md,
    flex: 1,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  userName: {
    fontSize: fontSize.md,
    fontWeight: '600',
  },
  userHandle: {
    fontSize: fontSize.sm,
  },
  menuButton: {
    padding: spacing.sm,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    gap: 4,
  },
  typeBadgeText: {
    fontSize: fontSize.xs,
    fontWeight: '600',
  },
  content: {
    fontSize: fontSize.md,
    lineHeight: 22,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  activityPreview: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  strengthMosaic: {
    padding: spacing.md,
  },
  strengthStats: {
    borderTopWidth: 1,
    paddingHorizontal: spacing.xs,
  },
  activityMapContainer: {
    borderTopLeftRadius: borderRadius.md,
    borderTopRightRadius: borderRadius.md,
    overflow: 'hidden',
  },
  activityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
  },
  sportBadge: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  activityTitleContainer: {
    flex: 1,
  },
  activityTitle: {
    fontSize: fontSize.md,
    fontWeight: '600',
  },
  activitySport: {
    fontSize: fontSize.xs,
  },
  activitySubtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  activityStats: {
    flexDirection: 'row',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderTopWidth: 1,
    justifyContent: 'space-around',
  },
  activityStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  activityStatValue: {
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
  activityBoostContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
  },
  eventPreview: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  eventHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  eventDateBadge: {
    width: 44,
    minHeight: 44,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  eventDateDay: {
    fontSize: fontSize.lg,
    fontWeight: '700',
  },
  eventDateMonth: {
    fontSize: fontSize.xs,
    fontWeight: '500',
    textTransform: 'uppercase',
  },
  eventInfo: {
    flex: 1,
  },
  eventTitle: {
    fontSize: fontSize.md,
    fontWeight: '600',
  },
  eventMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  eventLocation: {
    fontSize: fontSize.xs,
    marginLeft: 4,
    flex: 1,
  },
  eventTags: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  eventTag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  eventTagText: {
    fontSize: fontSize.xs,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    marginTop: spacing.md,
  },
});

// Memoized: these cards render inside FlatLists; React.memo skips re-renders when props are unchanged.
export const PostCard = React.memo(PostCardBase);
