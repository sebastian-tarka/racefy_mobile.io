import React, { useCallback, useState } from 'react';
import { Card } from '../ui/Card';
import { ReshareModal } from './ReshareModal';
import { FeedCardHeader } from './FeedCard.Header';
import { FeedCardActions } from './FeedCard.Actions';
import {
  AchievementBody,
  ActivityBody,
  ChallengeBody,
  EventBody,
  GeneralBody,
  SponsoredBody,
} from './FeedCard.Bodies';
import {
  type FeedCardProps,
  type FeedPostType,
  getEffectiveType,
  getTypeColors,
} from './FeedCard.utils';
import { useTheme } from '../../hooks/useTheme';
import { spacing } from '../../theme';

const ACCENT_WIDTH = 3;

// Re-export types for backward compatibility
const BODY_COMPONENTS: Record<FeedPostType, React.ComponentType<any>> = {
  general: GeneralBody,
  activity: ActivityBody,
  event: EventBody,
  sponsored: SponsoredBody,
  reshare: GeneralBody,
  achievement: AchievementBody,
  challenge: ChallengeBody,
  digest: GeneralBody,
  milestone: GeneralBody,
};

export const FeedCard = React.memo(function FeedCard({
  post,
  isOwner = false,
  onUserPress,
  onLikeChange,
  onBoostChange,
  onComment,
  onShareActivity,
  onActivityPress,
  onEventPress,
  onMenu,
  onReshare,
  onUnreshare,
  onOriginalPostUserPress,
}: FeedCardProps) {
  const { colors } = useTheme();
  const type = getEffectiveType(post);
  const Body = BODY_COMPONENTS[type];
  const typeColors = getTypeColors(type, colors);
  const marginBottom = type === 'general' ? 12 : 20;
  const [menuOpen, setMenuOpen] = useState(false);
  const [reshareModalVisible, setReshareModalVisible] = useState(false);

  const handleReshareSubmit = useCallback(
    async (content?: string, visibility?: string) => {
      if (onReshare) {
        await onReshare(content, visibility);
      }
    },
    [onReshare],
  );

  const handleOriginalPostPress = useCallback(() => {
    if (post.shared_post) {
      // Navigate to the original post's detail - use the shared post ID
      // This is handled by onComment-style navigation in parent
    }
  }, [post.shared_post]);

  return (
    <Card
      style={{
        marginBottom,
        ...(type === 'challenge' && { overflow: 'hidden' }),
        // The type of the post, as a coloured left edge. The padding makes up
        // for the wider border so both content edges stay equal.
        ...(type !== 'challenge' &&
          typeColors.accent && {
            borderLeftWidth: ACCENT_WIDTH,
            borderLeftColor: typeColors.accent,
            paddingLeft: spacing.lg - (ACCENT_WIDTH - 1),
          }),
      }}
      noPadding={type === 'challenge'}
    >
      {type !== 'challenge' && (
        <FeedCardHeader
          post={post}
          type={type}
          isOwner={isOwner}
          menuOpen={menuOpen}
          onToggleMenu={() => setMenuOpen(!menuOpen)}
          onUserPress={onUserPress}
          onMenu={onMenu}
        />
      )}
      <Body
        post={post}
        onActivityPress={onActivityPress}
        onEventPress={onEventPress}
        onOriginalPostPress={handleOriginalPostPress}
        onOriginalPostUserPress={onOriginalPostUserPress}
      />
      <FeedCardActions
        post={post}
        isOwner={isOwner}
        onLikeChange={onLikeChange}
        onBoostChange={onBoostChange}
        onComment={onComment}
        onShareActivity={onShareActivity}
        onResharePress={() => setReshareModalVisible(true)}
        onUnreshare={onUnreshare}
      />
      <ReshareModal
        visible={reshareModalVisible}
        onClose={() => setReshareModalVisible(false)}
        post={post}
        onSubmit={handleReshareSubmit}
      />
    </Card>
  );
});
