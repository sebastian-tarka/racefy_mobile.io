import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  TouchableOpacity,
  Image,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import {
  Input,
  Button,
  ScreenHeader,
  MediaPicker,
  MentionInput,
  ScreenContainer,
} from '../../components';
import { api } from '../../services/api';
import { logger } from '../../services/logger';
import { emitRefresh, useRefreshOn } from '../../services/refreshEvents';
import { useTheme } from '../../hooks/useTheme';
import { spacing, fontSize, borderRadius } from '../../theme';
import { fixStorageUrl } from '../../config/api';
import { stripMentionsForApi, apiTokensToLibraryFormat } from '../../utils/mentions';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import type { Post, Media, Photo, Video, MediaItem } from '../../types/api';
import { Text } from '../../components/ui/Text';

type Props = NativeStackScreenProps<RootStackParamList, 'PostForm'>;

type PostVisibility = 'public' | 'followers' | 'private';

// Existing media from server
interface ExistingMedia {
  id: number;
  type: 'image' | 'video';
  url: string;
  thumbnail_url?: string | null;
}

export function PostFormScreen({ navigation, route }: Props) {
  const { postId } = route.params || {};
  const isEditMode = !!postId;
  const { t } = useTranslation();
  const { colors } = useTheme();

  const [post, setPost] = useState<Post | null>(null);
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [visibility, setVisibility] = useState<PostVisibility>('public');
  const [existingMedia, setExistingMedia] = useState<ExistingMedia[]>([]);
  const [newMedia, setNewMedia] = useState<MediaItem[]>([]);
  const [mediaToDelete, setMediaToDelete] = useState<ExistingMedia[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(isEditMode);
  const screenTitle = isEditMode ? t('postForm.editTitle') : t('postForm.createTitle');

  // Detect if this is an activity post
  const isActivityPost = post?.type === 'activity';

  useEffect(() => {
    if (isEditMode && postId) {
      fetchPost(postId);
    }
  }, [postId]);

  // Refresh post data when activity is updated
  useRefreshOn('activities', () => {
    if (isEditMode && postId) {
      logger.info('api', 'Refreshing post after activity update', { postId });
      fetchPost(postId);
    }
  });

  const fetchPost = async (id: number) => {
    setIsFetching(true);
    try {
      const post = await api.getPost(id);
      logger.info('api', 'Fetched post for editing', {
        postId: id,
        hasPhotos: !!post.photos,
        photosCount: post.photos?.length || 0,
        hasVideos: !!post.videos,
        videosCount: post.videos?.length || 0,
        hasMedia: !!post.media,
        mediaCount: post.media?.length || 0,
      });
      populateForm(post);
    } catch (error) {
      logger.error('api', 'Failed to fetch post', { error });
      Alert.alert(t('common.error'), t('postForm.failedToLoad'));
      navigation.goBack();
    } finally {
      setIsFetching(false);
    }
  };

  const populateForm = (fetchedPost: Post) => {
    setPost(fetchedPost);
    setContent(apiTokensToLibraryFormat(fetchedPost.content || '', fetchedPost.mentions));
    setTitle(fetchedPost.title || '');
    setVisibility(fetchedPost.visibility || 'public');

    // Convert all media sources to unified format
    const mediaItems: ExistingMedia[] = [];

    // Add photos
    if (fetchedPost.photos && fetchedPost.photos.length > 0) {
      fetchedPost.photos.forEach((photo: Photo) => {
        const url = fixStorageUrl(photo.url);
        if (url) {
          mediaItems.push({
            id: photo.id,
            type: 'image',
            url,
          });
        }
      });
    }

    // Add videos
    if (fetchedPost.videos && fetchedPost.videos.length > 0) {
      fetchedPost.videos.forEach((video: Video) => {
        const url = fixStorageUrl(video.url);
        if (url) {
          mediaItems.push({
            id: video.id,
            type: 'video',
            url,
            thumbnail_url: video.thumbnail_url ? fixStorageUrl(video.thumbnail_url) : null,
          });
        }
      });
    }

    // Add unified media array
    if (fetchedPost.media && fetchedPost.media.length > 0) {
      fetchedPost.media.forEach((media: Media) => {
        // Avoid duplicates if both arrays are present
        if (!mediaItems.some((m) => m.id === media.id)) {
          const url = fixStorageUrl(media.url);
          if (url) {
            mediaItems.push({
              id: media.id,
              type: media.type,
              url,
              thumbnail_url: media.thumbnail_url ? fixStorageUrl(media.thumbnail_url) : null,
            });
          }
        }
      });
    }

    logger.info('api', 'Populated form with media', {
      existingMediaCount: mediaItems.length,
      mediaItems: mediaItems.map((m) => ({ id: m.id, type: m.type, hasUrl: !!m.url })),
    });
    setExistingMedia(mediaItems);
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Skip content validation for activity posts (content is read-only)
    // In create mode, allow media-only posts (no content required if media attached)
    const hasMedia = newMedia.length > 0 || existingMedia.length > 0;
    if (!isActivityPost && !content.trim() && !(!isEditMode && hasMedia)) {
      newErrors.content = t('postForm.validation.contentRequired');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRemoveExistingMedia = (media: ExistingMedia) => {
    setExistingMedia((prev) => prev.filter((m) => m.id !== media.id));
    setMediaToDelete((prev) => [...prev, media]);
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setIsLoading(true);
    try {
      if (isEditMode && postId) {
        // Update post
        // For activity posts, only send visibility (title/content are read-only)
        // For regular posts, send all fields
        const updateData = isActivityPost
          ? { visibility }
          : {
              content: stripMentionsForApi(content.trim()),
              title: title.trim() || undefined,
              visibility,
            };

        await api.updatePost(postId, updateData);

        // Delete removed media
        for (const media of mediaToDelete) {
          try {
            await api.deletePostMedia(media.id, media.type);
          } catch (error) {
            logger.error('api', `Failed to delete ${media.type}`, { error });
          }
        }

        // Upload new media
        for (const mediaItem of newMedia) {
          try {
            await api.uploadPostMedia(postId, mediaItem);
          } catch (error) {
            logger.error('api', 'Failed to upload media', { error });
          }
        }

        Alert.alert(t('common.success'), t('postForm.updateSuccess'));
      } else {
        // Create post
        const newPost = await api.createPost({
          content: stripMentionsForApi(content.trim()) || ' ',
          title: title.trim() || undefined,
          visibility,
        });

        // Upload media
        for (const mediaItem of newMedia) {
          try {
            await api.uploadPostMedia(newPost.id, mediaItem);
          } catch (error) {
            logger.error('api', 'Failed to upload media', { error });
          }
        }
      }
      // Refresh feed and posts list
      emitRefresh('feed');
      emitRefresh('posts');
      navigation.goBack();
    } catch (error) {
      logger.error('api', 'Failed to save post', { error });

      // Check if it's a 422 error about activity post content
      const response = (
        error as { response?: { status?: number; data?: { message?: string } } } | null
      )?.response;
      const isActivityContentError =
        response?.status === 422 && response?.data?.message?.toLowerCase().includes('activity');

      const errorMessage = isActivityContentError
        ? t('postForm.activityContentError')
        : isEditMode
          ? t('postForm.updateFailed')
          : t('postForm.createFailed');

      Alert.alert(t('common.error'), errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const visibilityOptions: { value: PostVisibility; label: string; icon: string }[] = [
    { value: 'public', label: t('settings.public'), icon: 'globe-outline' },
    { value: 'followers', label: t('settings.followersOnly'), icon: 'people-outline' },
    { value: 'private', label: t('settings.private'), icon: 'lock-closed-outline' },
  ];

  const totalMediaCount = existingMedia.length + newMedia.length;
  const maxItems = 10;
  const canAddMore = totalMediaCount < maxItems;

  if (isFetching) {
    return (
      <ScreenContainer>
        <ScreenHeader title={screenTitle} showBack onBack={() => navigation.goBack()} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <KeyboardAvoidingView style={styles.keyboardView} behavior="padding">
        <ScreenHeader title={screenTitle} showBack onBack={() => navigation.goBack()} />

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Info banner for activity posts */}
          {isActivityPost && (
            <View
              style={[
                styles.infoBanner,
                { backgroundColor: colors.infoLight, borderColor: colors.info },
              ]}
            >
              <Ionicons
                name="information-circle-outline"
                size={20}
                color={colors.info}
                style={styles.infoBannerIcon}
              />
              <View style={styles.infoBannerContent}>
                <Text style={[styles.infoBannerText, { color: colors.textPrimary }]}>
                  {t('postForm.activityPostInfo')}
                </Text>
                {post?.activity?.id && (
                  <TouchableOpacity
                    style={[styles.editActivityButton, { backgroundColor: colors.primary }]}
                    onPress={() =>
                      navigation.navigate('ActivityForm', { activityId: post.activity!.id })
                    }
                  >
                    <Ionicons name="pencil" size={14} color={colors.onPrimary} />
                    <Text style={[styles.editActivityButtonText, { color: colors.onPrimary }]}>
                      {t('postForm.editActivity')}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* Title (optional) */}
          <Input
            label={t('postForm.title')}
            placeholder={t('postForm.titlePlaceholder')}
            value={title}
            onChangeText={setTitle}
            editable={!isActivityPost}
          />

          {/* Content */}
          <View style={styles.inputContainer}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>
              {t('postForm.content')}
            </Text>
            {isActivityPost ? (
              <Input
                placeholder={t('postForm.contentPlaceholder')}
                value={content}
                onChangeText={(text) => {
                  setContent(text);
                  if (errors.content) {
                    setErrors((prev) => {
                      const newErrors = { ...prev };
                      delete newErrors.content;
                      return newErrors;
                    });
                  }
                }}
                multiline
                numberOfLines={6}
                style={styles.textArea}
                error={errors.content}
                editable={false}
              />
            ) : (
              <MentionInput
                placeholder={t('postForm.contentPlaceholder')}
                value={content}
                onChange={(text) => {
                  setContent(text);
                  if (errors.content) {
                    setErrors((prev) => {
                      const newErrors = { ...prev };
                      delete newErrors.content;
                      return newErrors;
                    });
                  }
                }}
                multiline
                numberOfLines={6}
                inputStyle={styles.textArea}
                error={errors.content}
              />
            )}
          </View>

          {/* Visibility Selector */}
          <View style={styles.inputContainer}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>
              {t('postForm.visibility')}
            </Text>
            <View style={styles.visibilityContainer}>
              {visibilityOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.visibilityOption,
                    {
                      backgroundColor:
                        visibility === option.value ? colors.primary : colors.cardBackground,
                      borderColor: visibility === option.value ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setVisibility(option.value)}
                >
                  <Ionicons
                    name={option.icon as any}
                    size={18}
                    color={visibility === option.value ? colors.onPrimary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.visibilityLabel,
                      {
                        color: visibility === option.value ? colors.onPrimary : colors.textPrimary,
                      },
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Media Section */}
          <View style={styles.inputContainer}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>{t('postForm.media')}</Text>

            {/* Existing Media */}
            {existingMedia.length > 0 && (
              <View style={styles.existingMediaContainer}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.mediaScrollContent}
                >
                  {existingMedia.map((media) => (
                    <View key={`existing-${media.id}`} style={styles.mediaThumbnail}>
                      <Image
                        source={{ uri: media.thumbnail_url || media.url }}
                        style={styles.thumbnailImage}
                      />
                      {media.type === 'video' && (
                        <View style={styles.videoOverlay}>
                          <Ionicons name="play-circle" size={24} color="#fff" />
                        </View>
                      )}
                      <TouchableOpacity
                        style={[styles.removeButton, { backgroundColor: colors.error }]}
                        onPress={() => handleRemoveExistingMedia(media)}
                      >
                        <Ionicons name="close" size={16} color={colors.onPrimary} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* New Media Picker */}
            {canAddMore && (
              <View style={styles.newMediaSection}>
                {(existingMedia.length > 0 || newMedia.length > 0) && (
                  <Text style={[styles.subLabel, { color: colors.textMuted }]}>
                    {t('postForm.addMoreMedia')}
                  </Text>
                )}
                <MediaPicker
                  media={newMedia}
                  onChange={setNewMedia}
                  maxItems={maxItems - existingMedia.length}
                  allowVideo
                />
              </View>
            )}

            {totalMediaCount > 0 && (
              <Text style={[styles.mediaCount, { color: colors.textMuted }]}>
                {totalMediaCount}/{maxItems} {t('postForm.mediaItems')}
              </Text>
            )}
          </View>

          {/* Submit Button */}
          <Button
            title={isEditMode ? t('postForm.updateButton') : t('postForm.createButton')}
            onPress={handleSubmit}
            loading={isLoading}
            style={styles.submitButton}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  inputContainer: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  subLabel: {
    fontSize: fontSize.xs,
    marginBottom: spacing.xs,
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  visibilityContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  visibilityOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: spacing.xs,
  },
  visibilityLabel: {
    fontSize: fontSize.xs,
    fontWeight: '500',
  },
  existingMediaContainer: {
    marginBottom: spacing.sm,
  },
  mediaScrollContent: {
    gap: spacing.sm,
  },
  mediaThumbnail: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  removeButton: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  newMediaSection: {
    marginTop: spacing.xs,
  },
  mediaCount: {
    fontSize: fontSize.xs,
    textAlign: 'right',
    marginTop: spacing.xs,
  },
  submitButton: {
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
  infoBanner: {
    flexDirection: 'row',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  infoBannerIcon: {
    marginRight: spacing.sm,
    marginTop: 2,
  },
  infoBannerContent: {
    flex: 1,
  },
  infoBannerText: {
    fontSize: fontSize.sm,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  editActivityButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
    gap: spacing.xs,
  },
  editActivityButtonText: {
    fontSize: fontSize.xs,
    fontWeight: '600',
  },
});
