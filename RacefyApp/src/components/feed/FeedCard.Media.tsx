import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { FeedVideo } from '../media/FeedVideo';
import { AutoDisplayImage } from '../media/AutoDisplayImage';
import { VideoPlayerManager } from '../../services/VideoPlayerManager';
import { ImageViewer } from '../media/ImageViewer';
import { ImageGallery } from '../media/ImageGallery';
import { VideoPlayer } from '../media/VideoPlayer';
import { MediaSlider } from '../media/MediaSlider';
import { useTheme } from '../../hooks/useTheme';
import type { Post, MentionMap } from '../../types/api';
import { MentionText } from '../comments/MentionText';
import {
  type FeedPostType,
  TEXT_TRUNCATION,
  truncateText,
  getTypeColors,
  buildMediaItems,
  fullUrlOf,
  previewUrlOf,
  useImageGallery,
  styles,
} from './FeedCard.utils';
import { Text } from '../ui/Text';

export function ExpandableContent({
  text,
  type,
  mentions,
}: {
  text: string;
  type: FeedPostType;
  mentions?: MentionMap;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const rules = TEXT_TRUNCATION[type];
  const { truncated, isTruncated } = truncateText(text, rules.maxLength, rules.maxSentences);
  const typeColors = getTypeColors(type, colors);

  const displayText = expanded ? text : truncated;

  return (
    <View>
      {mentions ? (
        <MentionText
          text={displayText}
          mentions={mentions}
          style={[styles.expandableText, { color: colors.textPrimary }]}
        />
      ) : (
        <Text style={[styles.expandableText, { color: colors.textPrimary }]}>{displayText}</Text>
      )}
      {isTruncated && !expanded && (
        <TouchableOpacity onPress={() => setExpanded(true)}>
          <Text style={[styles.expandableToggle, { color: typeColors.expand }]}>
            {t('feed.showMore')}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function GalleryModals({
  galleryVisible,
  setGalleryVisible,
  galleryIndex,
  imageUrls,
  expandedImage,
  setExpandedImage,
}: any) {
  return (
    <>
      {galleryVisible && imageUrls.length > 0 && (
        <ImageGallery
          images={imageUrls}
          initialIndex={galleryIndex}
          visible={galleryVisible}
          onClose={() => setGalleryVisible(false)}
        />
      )}
      {expandedImage && (
        <ImageViewer uri={expandedImage} visible={true} onClose={() => setExpandedImage(null)} />
      )}
    </>
  );
}

export function PostMedia({ post, heroMode = true }: { post: Post; heroMode?: boolean }) {
  const {
    expandedImage,
    setExpandedImage,
    galleryVisible,
    setGalleryVisible,
    galleryIndex,
    openGallery,
  } = useImageGallery();
  const [expandedVideo, setExpandedVideoRaw] = useState<string | null>(null);
  const setExpandedVideo = (url: string | null) => {
    if (url) VideoPlayerManager.pauseAll();
    setExpandedVideoRaw(url);
  };
  const items = buildMediaItems(post);
  if (items.length === 0) return null;

  const imageUrls = items.filter((item) => item.type === 'image').map(fullUrlOf);

  // Use slider for multiple media items
  if (items.length > 1) {
    return (
      <View>
        <MediaSlider
          items={items}
          onImagePress={(index) => {
            const imageIndex =
              items.slice(0, index + 1).filter((it) => it.type === 'image').length - 1;
            if (imageIndex >= 0) {
              if (imageUrls.length > 1) {
                openGallery(imageIndex);
              } else {
                setExpandedImage(fullUrlOf(items[index]));
              }
            }
          }}
          onVideoPress={(index) => setExpandedVideo(items[index].url)}
        />
        <GalleryModals
          {...{
            galleryVisible,
            setGalleryVisible,
            galleryIndex,
            imageUrls,
            expandedImage,
            setExpandedImage,
          }}
        />
        {expandedVideo && (
          <VideoPlayer uri={expandedVideo} visible={true} onClose={() => setExpandedVideo(null)} />
        )}
      </View>
    );
  }

  // Single media item
  const item = items[0];
  if (item.type === 'video') {
    return (
      <View>
        <FeedVideo
          key={`post-${post.id}-video-${item.id}`}
          videoUrl={item.url}
          thumbnailUrl={item.thumbnailUrl}
          aspectRatio={item.aspectRatio || 16 / 9}
          onExpand={() => setExpandedVideo(item.url)}
        />
        {expandedVideo && (
          <VideoPlayer uri={expandedVideo} visible={true} onClose={() => setExpandedVideo(null)} />
        )}
      </View>
    );
  }

  return (
    <>
      <View style={heroMode ? styles.heroMediaContainer : styles.supplementaryMediaContainer}>
        <AutoDisplayImage
          imageUrl={previewUrlOf(item)}
          onExpand={() => setExpandedImage(fullUrlOf(item))}
          previewHeight={300}
        />
      </View>
      <GalleryModals
        {...{
          galleryVisible,
          setGalleryVisible,
          galleryIndex,
          imageUrls,
          expandedImage,
          setExpandedImage,
        }}
      />
    </>
  );
}
