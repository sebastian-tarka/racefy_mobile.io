import React, { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
  ViewToken,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useIsFocused } from '@react-navigation/native';
import { LazyRoutePreview as RoutePreview } from '../map/LeafletMap';
import { FeedVideo } from '../media/FeedVideo';
import { AutoDisplayImage } from '../media/AutoDisplayImage';
import { MediaGrid } from '../media/MediaGrid';
import { MentionText } from '../comments/MentionText';
import { mergeActivityPhotos, mergeActivityVideos } from '../../utils/activityMedia';
import { useAutoAdvance } from '../../hooks/useAutoAdvance';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { ImageViewer } from '../media/ImageViewer';
import { ImageGallery } from '../media/ImageGallery';
import { useTheme } from '../../hooks/useTheme';
import { useUnits } from '../../hooks/useUnits';
import { fixStorageUrl } from '../../config/api';
import type { Activity, Post } from '../../types/api';
import {
  formatDuration,
  fullUrlOf,
  getEffortLevel,
  getSportIcon,
  photoMediaItem,
  type PostMediaItem,
  previewUrlOf,
  styles,
  truncateDescription,
  useImageGallery,
  videoMediaItem,
} from './FeedCard.utils';
import { pickRouteMapUrl } from '../../utils/imageVariants';
import { isRouteMapPending } from '../../utils/routeMap';
import { borderRadius, fontSize, spacing, msFont } from '../../theme';
import {
  hasStrengthSession,
  isAutoStrengthText,
  StrengthFeedPanel,
  StrengthMetricStrip,
  strengthMetrics,
} from '../strength';

/* ──────────────────────────────────────────────────────────
 * Activity Stats — Prominent horizontal bar under the map
 * ────────────────────────────────────────────────────────── */
function ActivityStatsBar({ activity }: { activity: Activity }) {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const { formatDistance: fmtDistance, formatElevation, units } = useUnits();

  // Strength: volume and records sit in the panel above; here the rest of the
  // session at a glance (duration · sets · exercises · RPE).
  if (hasStrengthSession(activity.strength_session)) {
    return (
      <StrengthMetricStrip
        variant="bar"
        items={strengthMetrics(activity.strength_session, activity.duration, {
          formatDuration,
          t,
          locale: i18n.language,
          units,
        })}
      />
    );
  }

  const stats = [
    {
      label: t('activity.stats.distance'),
      value: fmtDistance(activity.distance),
      icon: 'navigate-outline' as const,
    },
    {
      label: t('activity.stats.duration'),
      value: formatDuration(activity.duration),
      icon: 'time-outline' as const,
    },
    {
      label: t('activity.stats.elevationGain'),
      value: formatElevation(activity.elevation_gain || 0),
      icon: 'trending-up' as const,
    },
  ];

  return (
    <View
      style={[
        actStyles.statsBar,
        { backgroundColor: colors.cardBackground, borderTopColor: colors.border },
      ]}
    >
      {stats.map((stat, i) => (
        <React.Fragment key={i}>
          {i > 0 && <View style={[actStyles.statsDivider, { backgroundColor: colors.border }]} />}
          <View style={actStyles.statItem}>
            <Text style={[actStyles.statValue, { color: colors.textPrimary }]}>{stat.value}</Text>
            <Text style={[actStyles.statLabel, { color: colors.textSecondary }]}>{stat.label}</Text>
          </View>
        </React.Fragment>
      ))}
    </View>
  );
}

/* ──────────────────────────────────────────────────────────
 * Hero Route Map — Full-bleed map with distance overlay
 * ────────────────────────────────────────────────────────── */
function HeroRouteMap({
  activity,
  onActivityPress,
}: {
  activity: Activity;
  onActivityPress?: () => void;
}) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { formatDistance: fmtDistance } = useUnits();

  return (
    <TouchableOpacity
      style={actStyles.heroMapContainer}
      onPress={onActivityPress}
      activeOpacity={0.85}
      disabled={!onActivityPress}
    >
      <RoutePreview
        routePreviewUrl={fixStorageUrl(activity.route_preview_url)}
        routeMapUrl={fixStorageUrl(pickRouteMapUrl(activity))}
        routeSvg={activity.route_svg}
        pending={isRouteMapPending(activity)}
        trackData={undefined}
        activityId={activity.id}
        height={280}
        backgroundColor={colors.background}
        showStartMarker={activity.gps_track?.show_start_marker ?? true}
        showFinishMarker={activity.gps_track?.show_finish_marker ?? true}
        startPoint={activity.gps_track?.start_point ?? null}
        finishPoint={activity.gps_track?.finish_point ?? null}
      />
      {/* Gradient overlay at bottom for distance badge */}
      <LinearGradient colors={['transparent', 'rgba(0,0,0,0.5)']} style={actStyles.heroGradient} />
      {/* Distance overlay */}
      {activity.distance > 0 && (
        <View style={actStyles.distanceOverlay}>
          <Text style={actStyles.distanceValue}>{fmtDistance(activity.distance)}</Text>
        </View>
      )}
      {/* View details button */}
      {onActivityPress && (
        <TouchableOpacity
          style={actStyles.viewDetailsBtn}
          onPress={onActivityPress}
          activeOpacity={0.8}
        >
          <Text style={actStyles.viewDetailsTxt}>{t('feed.viewDetails')}</Text>
          <Ionicons name="arrow-forward" size={14} color="#fff" />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

/* ──────────────────────────────────────────────────────────
 * Activity Media Slider — route map + photos/videos carousel
 * ────────────────────────────────────────────────────────── */
function ActivityMediaSlider({
  activity,
  mediaItems,
  imageUrls,
  onActivityPress,
  openGallery,
  setExpandedImage,
}: {
  activity: Activity;
  mediaItems: PostMediaItem[];
  imageUrls: string[];
  onActivityPress?: () => void;
  openGallery: (index: number) => void;
  setExpandedImage: (uri: string) => void;
}) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { formatDistance: fmtDistance } = useUnits();
  // Slide width must match snapToInterval, so both derive from the live window
  // width — a frozen value would break paging after a window resize.
  const { width: windowWidth } = useWindowDimensions();
  const mediaWidth = windowWidth - spacing.lg * 2 - 2;
  const slideStyle = { width: mediaWidth };
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const mapPending = isRouteMapPending(activity);
  const hasRouteMap =
    mapPending || activity.route_preview_url || activity.route_map_url || activity.route_svg;

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems.length > 0) setActiveIndex(viewableItems[0].index || 0);
  }).current;

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 50 }).current;

  const slides = hasRouteMap ? [{ type: 'route' as const }, ...mediaItems] : mediaItems;

  // Cards with more than one thing to show move on by themselves, so a photo
  // set is seen without asking anyone to swipe. A video slide holds: pulling
  // the view away from something that is playing is worse than stopping.
  const activeSlide = slides[activeIndex];
  const reduceMotion = useReduceMotion();
  const isFocused = useIsFocused();
  const { pause, resume } = useAutoAdvance({
    count: slides.length,
    index: activeIndex,
    enabled: isFocused && !reduceMotion && activeSlide?.type !== 'video',
    onAdvance: (next) => {
      flatListRef.current?.scrollToOffset({ offset: next * mediaWidth, animated: true });
    },
  });

  const renderItem = ({
    item,
    index,
  }: {
    item: PostMediaItem | { type: 'route' };
    index: number;
  }) => {
    if (item.type === 'route' && hasRouteMap) {
      return (
        <View style={slideStyle}>
          <TouchableOpacity
            style={sliderStyles.routeContainer}
            onPress={onActivityPress}
            activeOpacity={0.85}
            disabled={!onActivityPress}
          >
            <RoutePreview
              routePreviewUrl={fixStorageUrl(activity.route_preview_url)}
              routeMapUrl={fixStorageUrl(pickRouteMapUrl(activity))}
              routeSvg={activity.route_svg}
              pending={isRouteMapPending(activity)}
              trackData={undefined}
              activityId={activity.id}
              height={280}
              backgroundColor={colors.background}
              showStartMarker={activity.gps_track?.show_start_marker ?? true}
              showFinishMarker={activity.gps_track?.show_finish_marker ?? true}
              startPoint={activity.gps_track?.start_point ?? null}
              finishPoint={activity.gps_track?.finish_point ?? null}
            />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.5)']}
              style={actStyles.heroGradient}
            />
            {activity.distance > 0 && (
              <View style={actStyles.distanceOverlay}>
                <Text style={actStyles.distanceValue}>{fmtDistance(activity.distance)}</Text>
              </View>
            )}
            {onActivityPress && (
              <TouchableOpacity
                style={actStyles.viewDetailsBtn}
                onPress={onActivityPress}
                activeOpacity={0.8}
              >
                <Text style={actStyles.viewDetailsTxt}>{t('feed.viewDetails')}</Text>
                <Ionicons name="arrow-forward" size={14} color="#fff" />
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        </View>
      );
    }

    const mediaItem = item as PostMediaItem;
    if (mediaItem.type === 'video') {
      return (
        <View style={slideStyle}>
          <FeedVideo
            videoUrl={mediaItem.url}
            thumbnailUrl={mediaItem.thumbnailUrl}
            aspectRatio={mediaItem.aspectRatio || 16 / 9}
          />
        </View>
      );
    }

    const imageIndex = mediaItems.slice(0, index).filter((it) => it.type === 'image').length;
    return (
      <View style={slideStyle}>
        <AutoDisplayImage
          imageUrl={previewUrlOf(mediaItem)}
          onExpand={() =>
            imageUrls.length > 1 ? openGallery(imageIndex) : setExpandedImage(fullUrlOf(mediaItem))
          }
          previewHeight={280}
        />
      </View>
    );
  };

  return (
    <View style={sliderStyles.container}>
      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderItem}
        keyExtractor={(item, index) =>
          item.type === 'route' ? 'route-map' : `${(item as PostMediaItem).id}-${index}`
        }
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        onScrollBeginDrag={pause}
        onScrollEndDrag={resume}
        decelerationRate="fast"
        snapToInterval={mediaWidth}
        snapToAlignment="center"
        removeClippedSubviews
      />
      {slides.length > 1 && (
        <View style={sliderStyles.pagination}>
          {slides.map((_, i) => (
            <View key={i} style={[sliderStyles.dot, i === activeIndex && sliderStyles.dotActive]} />
          ))}
        </View>
      )}
    </View>
  );
}

/* ──────────────────────────────────────────────────────────
 * Main ActivityBody
 * ────────────────────────────────────────────────────────── */
export function ActivityBody({
  post,
  onActivityPress,
}: {
  post: Post;
  onActivityPress?: () => void;
}) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const {
    expandedImage,
    setExpandedImage,
    galleryVisible,
    setGalleryVisible,
    galleryIndex,
    openGallery,
  } = useImageGallery();
  const activity = post.activity;

  const [showFullDescription, setShowFullDescription] = useState(false);

  const { imageUrls, mediaItems } = useMemo(() => {
    // Both sides: the backend keeps activity media on the activity now, but a
    // post can still own it — see mergeActivityPhotos.
    const items: PostMediaItem[] = [
      ...mergeActivityVideos(post).map(videoMediaItem),
      ...mergeActivityPhotos(post).map(photoMediaItem),
    ];
    const urls = items.filter((item) => item.type === 'image').map(fullUrlOf);
    return { imageUrls: urls, mediaItems: items };
  }, [post]);

  // Hooks above must run unconditionally; guard the missing-activity case after them.
  if (!activity) return null;

  // While a strength workout's description is still the generated sets list
  // (`description_is_auto`), the panel shows the same thing: the text goes,
  // unless the post carries a text of the athlete's own. An edited description
  // is theirs and shows as for any activity.
  const strength = hasStrengthSession(activity.strength_session) ? activity.strength_session : null;
  const autoDescription = !!strength?.description_is_auto;
  const bodyText = autoDescription
    ? isAutoStrengthText(strength, post.content, activity.description)
      ? null
      : post.content
    : activity.description;
  const bodyMentions = autoDescription ? post.mentions : activity.mentions;

  const truncatedDesc = bodyText
    ? truncateDescription(bodyText, 120)
    : { text: '', isTruncated: false };

  const mapPending = isRouteMapPending(activity);
  const hasRouteMap =
    mapPending || activity.route_preview_url || activity.route_map_url || activity.route_svg;

  const hasMedia = mediaItems.length > 0;

  // Determine effort level for badge color
  const effort = getEffortLevel(activity.sport_type?.name, activity.distance, activity.duration);
  const effortColors: Record<string, { bg: string; text: string }> = {
    Easy: { bg: colors.success + '20', text: colors.success },
    Moderate: { bg: colors.warning + '20', text: colors.warning },
    Hard: { bg: colors.error + '20', text: colors.error },
  };

  return (
    <>
      {/* Gallery modals */}
      {galleryVisible && imageUrls.length > 0 && (
        <ImageGallery
          images={imageUrls}
          initialIndex={galleryIndex}
          visible={galleryVisible}
          onClose={() => setGalleryVisible(false)}
        />
      )}
      {expandedImage && (
        <ImageViewer uri={expandedImage} visible onClose={() => setExpandedImage(null)} />
      )}

      {/* Description + sport badge row */}
      <View style={styles.bodyPadding}>
        {post.title && (
          <Text style={[styles.bodyTitle, { color: colors.textPrimary }]}>{post.title}</Text>
        )}
        {bodyText && (
          <View>
            {bodyMentions ? (
              <MentionText
                text={showFullDescription ? bodyText : truncatedDesc.text}
                mentions={bodyMentions}
                style={[styles.expandableText, { color: colors.textPrimary }]}
              />
            ) : (
              <Text style={[styles.expandableText, { color: colors.textPrimary }]}>
                {showFullDescription ? bodyText : truncatedDesc.text}
              </Text>
            )}
            {truncatedDesc.isTruncated && !showFullDescription && (
              <TouchableOpacity onPress={() => setShowFullDescription(true)}>
                <Text style={[styles.showMoreLink, { color: colors.primary }]}>
                  {t('feed.showMore')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Compact tag pills row */}
        <View style={actStyles.tagRow}>
          <View style={[actStyles.sportBadge, { backgroundColor: colors.primary + '15' }]}>
            <Ionicons
              name={getSportIcon(activity.sport_type?.name)}
              size={14}
              color={colors.primary}
            />
            <Text style={[actStyles.sportBadgeText, { color: colors.primary }]}>
              {activity.sport_type?.name || t('sports.other')}
            </Text>
          </View>
          {effort && effortColors[effort.label] && (
            <View
              style={[actStyles.sportBadge, { backgroundColor: effortColors[effort.label].bg }]}
            >
              <Text style={[actStyles.sportBadgeText, { color: effortColors[effort.label].text }]}>
                {effort.label}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Strength session: where a run shows its map */}
      {strength && <StrengthFeedPanel session={strength} onPress={onActivityPress} />}

      {/* Hero visual area — padded with rounded corners to match content */}
      {hasRouteMap && hasMedia ? (
        <View style={actStyles.paddedMedia}>
          <View style={actStyles.mediaRounded}>
            <ActivityMediaSlider
              activity={activity}
              mediaItems={mediaItems}
              imageUrls={imageUrls}
              onActivityPress={onActivityPress}
              openGallery={openGallery}
              setExpandedImage={setExpandedImage}
            />
          </View>
        </View>
      ) : hasRouteMap ? (
        <View style={actStyles.paddedMedia}>
          <View style={actStyles.mediaRounded}>
            <HeroRouteMap activity={activity} onActivityPress={onActivityPress} />
          </View>
        </View>
      ) : mediaItems.length > 1 ? (
        <View style={actStyles.paddedMedia}>
          <View style={actStyles.mediaRounded}>
            <MediaGrid items={mediaItems} />
          </View>
        </View>
      ) : mediaItems.length === 1 ? (
        mediaItems[0].type === 'video' ? (
          <View style={actStyles.paddedMedia}>
            <View style={actStyles.mediaRounded}>
              <FeedVideo
                key={`post-${post.id}-activity-video-${mediaItems[0].id}`}
                videoUrl={mediaItems[0].url}
                thumbnailUrl={mediaItems[0].thumbnailUrl}
                aspectRatio={mediaItems[0].aspectRatio || 16 / 9}
              />
            </View>
          </View>
        ) : (
          <View style={actStyles.paddedMedia}>
            <View style={actStyles.mediaRounded}>
              <AutoDisplayImage
                imageUrl={previewUrlOf(mediaItems[0])}
                onExpand={() => setExpandedImage(fullUrlOf(mediaItems[0]))}
                previewHeight={280}
              />
            </View>
          </View>
        )
      ) : null}

      {/* Stats bar — prominent, always visible */}
      <ActivityStatsBar activity={activity} />
    </>
  );
}

/* ──────────────────────────────────────────────────────────
 * Styles
 * ────────────────────────────────────────────────────────── */
const actStyles = StyleSheet.create({
  // Stats bar
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderTopWidth: 1,
    marginTop: spacing.sm,
  },
  statsDivider: {
    width: 1,
    height: 32,
    marginHorizontal: spacing.sm,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  statLabel: {
    fontSize: msFont(11),
    fontWeight: '500',
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },

  // Padded media — no extra horizontal padding, Card already provides spacing.lg
  paddedMedia: {
    marginTop: spacing.sm,
  },
  mediaRounded: {
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },

  // Hero map
  heroMapContainer: {
    height: 280,
    position: 'relative',
    overflow: 'hidden',
  },
  heroGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 80,
  },
  distanceOverlay: {
    position: 'absolute',
    bottom: spacing.md,
    left: spacing.lg,
  },
  distanceValue: {
    color: '#fff',
    fontSize: msFont(26),
    fontWeight: '800',
    letterSpacing: -0.5,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  viewDetailsBtn: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    gap: spacing.xs,
  },
  viewDetailsTxt: {
    color: '#fff',
    fontSize: fontSize.sm,
    fontWeight: '600',
  },

  // Tag pills
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  sportBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    gap: 4,
  },
  sportBadgeText: {
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
});

const sliderStyles = StyleSheet.create({
  container: { position: 'relative' },
  // `slide` lives inline in ActivityMediaSlider — its width comes from the live
  // window size (media area = window minus the Card's spacing.lg padding + border).
  routeContainer: { height: 280, position: 'relative', overflow: 'hidden' },
  pagination: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  dotActive: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
