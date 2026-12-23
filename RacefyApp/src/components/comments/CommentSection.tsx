import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { CommentItem } from './CommentItem';
import { CommentInput } from './CommentInput';
import { Card } from '../ui/Card';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import { logger } from '../../services/logger';
import { emitRefresh } from '../../services/refreshEvents';
import { fontSize, spacing } from '../../theme';
import type { Comment, CommentableType, MediaItem, User } from '../../types/api';
import { Text } from '../ui/Text';

interface CommentSectionParts {
  header: React.ReactNode;
  commentList: React.ReactNode;
  commentInput: React.ReactNode;
  /** Re-fetches the comments when they are shown — call it from the screen's pull-to-refresh. */
  refreshComments: () => void;
}

interface CommentSectionProps {
  commentableType: CommentableType;
  commentableId: number;
  onUserPress?: (user: User) => void;
  initialExpanded?: boolean;
  commentsCount?: number;
  onInputFocus?: () => void;
  renderLayout?: (parts: CommentSectionParts) => React.ReactNode;
}

export function CommentSection({
  commentableType,
  commentableId,
  onUserPress,
  initialExpanded = false,
  commentsCount = 0,
  onInputFocus,
  renderLayout,
}: CommentSectionProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { isAuthenticated, user } = useAuth();

  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(initialExpanded);
  const [replyingTo, setReplyingTo] = useState<Comment | null>(null);
  const [localCommentsCount, setLocalCommentsCount] = useState(commentsCount);

  /** Only the latest fetch may write — a slow first load must not overwrite a refresh. */
  const fetchSeq = useRef(0);

  const fetchComments = useCallback(async () => {
    const seq = ++fetchSeq.current;
    setIsLoading(true);
    setError(null);

    try {
      let fetchedComments: Comment[];
      switch (commentableType) {
        case 'post':
          fetchedComments = await api.getComments(commentableId);
          break;
        case 'event':
          fetchedComments = await api.getEventComments(commentableId);
          break;
        default:
          fetchedComments = [];
      }
      if (seq !== fetchSeq.current) return;
      setComments(fetchedComments);
      setLocalCommentsCount(fetchedComments.length);
    } catch {
      if (seq === fetchSeq.current) setError(t('comments.failedToLoad'));
    } finally {
      if (seq === fetchSeq.current) setIsLoading(false);
    }
  }, [commentableType, commentableId, t]);

  useEffect(() => {
    if (isExpanded && comments.length === 0 && isAuthenticated) {
      fetchComments();
    }
  }, [isExpanded, fetchComments, comments.length, isAuthenticated]);

  // Collapsed or signed out there is nothing on screen to refresh; expanding fetches anyway.
  // The list stays visible meanwhile — the spinner shows only while it is empty.
  const refreshComments = useCallback(() => {
    if (isExpanded && isAuthenticated) fetchComments();
  }, [isExpanded, isAuthenticated, fetchComments]);

  const handleCreateComment = async (content: string, photo?: MediaItem) => {
    const data = {
      content,
      parent_id: replyingTo?.id,
      photo,
    };

    let newComment: Comment;
    switch (commentableType) {
      case 'post':
        newComment = await api.createComment(commentableId, data);
        break;
      case 'event':
        newComment = await api.createEventComment(commentableId, data);
        break;
      default:
        throw new Error('Invalid commentable type');
    }

    // Add user info to the new comment
    if (user) {
      newComment.user = user;
    }

    if (replyingTo) {
      // Add as reply to parent comment
      setComments((prev) =>
        prev.map((c) =>
          c.id === replyingTo.id ? { ...c, replies: [...(c.replies || []), newComment] } : c,
        ),
      );
    } else {
      // Add as top-level comment
      setComments((prev) => [newComment, ...prev]);
    }

    setLocalCommentsCount((prev) => prev + 1);
    setReplyingTo(null);
    emitRefresh('feed');
  };

  const handleDeleteComment = useCallback(
    async (commentId: number) => {
      await api.deleteComment(commentId);
      // The API removes a top-level comment together with its replies and takes all of them out of
      // comments_count (API 2026-11-09), so the local count drops by the whole thread.
      const deletedTopLevel = comments.find((c) => c.id === commentId);
      const removed = 1 + (deletedTopLevel?.replies?.length ?? 0);
      setComments((prev) => {
        // Remove from top-level
        const filtered = prev.filter((c) => c.id !== commentId);
        // Only recreate comment objects that actually have the deleted reply
        return filtered.map((c) => {
          if (!c.replies?.some((r) => r.id === commentId)) return c;
          return { ...c, replies: c.replies!.filter((r) => r.id !== commentId) };
        });
      });
      setLocalCommentsCount((prev) => Math.max(0, prev - removed));
      emitRefresh('feed');
    },
    [comments],
  );

  const handleEditComment = useCallback(
    async (
      commentId: number,
      data: { content: string; deleteMediaId?: number; newMedia?: MediaItem },
    ) => {
      // Delete existing media if requested (before update)
      if (data.deleteMediaId) {
        try {
          await api.deleteCommentPhoto(commentId, data.deleteMediaId);
        } catch (e) {
          logger.warn('api', 'Failed to delete photo', { error: e });
        }
      }

      // Update comment content (with optional new photo - replaces existing)
      const updatedComment = await api.updateComment(commentId, data.content, data.newMedia);

      // Update local state with the returned comment data
      setComments((prev) =>
        prev.map((c) => {
          if (c.id === commentId) {
            return {
              ...c,
              content: updatedComment.content,
              mentions: updatedComment.mentions ?? c.mentions,
              photos: updatedComment.photos || [],
            };
          }
          // Check in replies
          if (c.replies) {
            return {
              ...c,
              replies: c.replies.map((r) => {
                if (r.id === commentId) {
                  return {
                    ...r,
                    content: updatedComment.content,
                    mentions: updatedComment.mentions ?? r.mentions,
                    photos: updatedComment.photos || [],
                  };
                }
                return r;
              }),
            };
          }
          return c;
        }),
      );
    },
    [],
  );

  const handleReply = useCallback((comment: Comment) => {
    setReplyingTo(comment);
  }, []);

  const handleCancelReply = useCallback(() => {
    setReplyingTo(null);
  }, []);

  const toggleExpanded = () => {
    setIsExpanded((prev) => !prev);
  };

  const renderComment = useCallback(
    ({ item }: { item: Comment }) => (
      <CommentItem
        comment={item}
        onDelete={handleDeleteComment}
        onEdit={handleEditComment}
        onReply={handleReply}
        onUserPress={onUserPress}
      />
    ),
    [handleDeleteComment, handleEditComment, handleReply, onUserPress],
  );

  const renderEmpty = () => {
    if (isLoading) {
      return (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>{error}</Text>
          <TouchableOpacity onPress={fetchComments}>
            <Text style={[styles.retryText, { color: colors.primary }]}>
              {t('common.tryAgain')}
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="chatbubble-outline" size={32} color={colors.textMuted} />
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          {t('comments.noComments')}
        </Text>
        <Text style={[styles.emptySubtext, { color: colors.textMuted }]}>
          {t('comments.beFirst')}
        </Text>
      </View>
    );
  };

  const headerNode = (
    <TouchableOpacity style={styles.header} onPress={toggleExpanded}>
      <View style={styles.headerLeft}>
        <Ionicons name="chatbubbles-outline" size={20} color={colors.textPrimary} />
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          {t('comments.title')}
        </Text>
        {localCommentsCount > 0 && (
          <View style={[styles.countBadge, { backgroundColor: colors.primary }]}>
            <Text style={[styles.countText, { color: colors.onPrimary }]}>
              {localCommentsCount}
            </Text>
          </View>
        )}
      </View>
      <Ionicons
        name={isExpanded ? 'chevron-up' : 'chevron-down'}
        size={20}
        color={colors.textMuted}
      />
    </TouchableOpacity>
  );

  const commentListNode = isExpanded ? (
    isAuthenticated ? (
      <View style={styles.listContent}>
        {comments.length === 0
          ? renderEmpty()
          : comments.map((item) => (
              <React.Fragment key={String(item.id)}>{renderComment({ item })}</React.Fragment>
            ))}
      </View>
    ) : (
      <View style={styles.authPrompt}>
        <Ionicons name="lock-closed-outline" size={32} color={colors.textMuted} />
        <Text style={[styles.authPromptTitle, { color: colors.textPrimary }]}>
          {t('comments.signInRequired')}
        </Text>
        <Text style={[styles.authPromptText, { color: colors.textMuted }]}>
          {t('comments.signInToViewComments')}
        </Text>
      </View>
    )
  ) : null;

  const commentInputNode =
    isExpanded && isAuthenticated ? (
      <CommentInput
        onSubmit={handleCreateComment}
        replyingTo={replyingTo}
        onCancelReply={handleCancelReply}
        onFocus={onInputFocus}
        placeholder={
          replyingTo ? t('comments.replyPlaceholder', { name: replyingTo.user?.name }) : undefined
        }
      />
    ) : null;

  if (renderLayout) {
    return renderLayout({
      header: headerNode,
      commentList: commentListNode,
      commentInput: commentInputNode,
      refreshComments,
    });
  }

  return (
    <Card style={styles.container}>
      {headerNode}
      {commentListNode}
      {commentInputNode}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: fontSize.md,
    fontWeight: '600',
    marginLeft: spacing.sm,
  },
  countBadge: {
    marginLeft: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 10,
  },
  countText: {
    fontSize: fontSize.xs,
    fontWeight: '600',
  },
  listContent: {
    paddingVertical: spacing.sm,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    fontSize: fontSize.sm,
    marginTop: spacing.sm,
  },
  emptySubtext: {
    fontSize: fontSize.xs,
    marginTop: spacing.xs,
  },
  retryText: {
    fontSize: fontSize.sm,
    fontWeight: '500',
    marginTop: spacing.sm,
  },
  authPrompt: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  authPromptTitle: {
    fontSize: fontSize.md,
    fontWeight: '600',
    marginTop: spacing.sm,
  },
  authPromptText: {
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
});
