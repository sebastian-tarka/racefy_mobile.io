import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { ScreenContainer, ScreenHeader, EmptyState, Button } from '../../components';
import { useTheme } from '../../hooks/useTheme';
import { useSubscription } from '../../hooks/useSubscription';
import { api } from '../../services/api';
import { logger } from '../../services/logger';
import { spacing, fontSize, borderRadius, msFont } from '../../theme';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import type { AiActivityReport } from '../../types/reports';
import { REPORT_STATUS_COLORS } from './reportStatusColors';
import { getErrorMessage } from '../../utils/errors';
import { useMarkSectionSeen } from '../../hooks/useNavBadges';
import { formatIntlDateTime } from '../../utils/dateFormat';
import { Text } from '../../components/ui/Text';

type Props = NativeStackScreenProps<RootStackParamList, 'AiActivityReports'>;

export function AiActivityReportsScreen({ navigation }: Props) {
  const { t } = useTranslation();
  useMarkSectionSeen('ai_reports');
  const { colors } = useTheme();
  const { tier } = useSubscription();

  const [reports, setReports] = useState<AiActivityReport[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const fetchPage = useCallback(async (pageNum: number, mode: 'refresh' | 'append') => {
    try {
      const response = await api.listActivityReports(pageNum);
      setReports((prev) => (mode === 'refresh' ? response.data : [...prev, ...response.data]));
      setPage(response.meta.current_page);
      setLastPage(response.meta.last_page);
    } catch (error) {
      logger.error('api', 'Failed to load activity reports', { error: getErrorMessage(error) });
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setIsLoading(true);
      await fetchPage(1, 'refresh');
      if (mounted) setIsLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, [fetchPage]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await fetchPage(1, 'refresh');
    setIsRefreshing(false);
  }, [fetchPage]);

  const handleLoadMore = useCallback(async () => {
    if (isLoadingMore || page >= lastPage) return;
    setIsLoadingMore(true);
    await fetchPage(page + 1, 'append');
    setIsLoadingMore(false);
  }, [fetchPage, isLoadingMore, page, lastPage]);

  const formatDate = (iso: string) =>
    formatIntlDateTime(iso, {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

  const renderCard = ({ item }: { item: AiActivityReport }) => {
    const statusColor = REPORT_STATUS_COLORS[item.status];
    const count = item.activity_ids.length;
    const countLabel =
      count === 1
        ? t('insights.aiReports.activityIncluded', { count })
        : t('insights.aiReports.activitiesIncluded', { count });

    return (
      <TouchableOpacity
        style={[
          styles.card,
          { backgroundColor: colors.cardBackground, borderColor: colors.border },
        ]}
        onPress={() => navigation.navigate('AiActivityReportDetail', { reportId: item.id })}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardEmoji}>🤖</Text>
          <View style={styles.cardHeaderText}>
            <Text style={[styles.cardDate, { color: colors.textPrimary }]}>
              {formatDate(item.created_at)}
            </Text>
            <Text style={[styles.cardMeta, { color: colors.textSecondary }]}>{countLabel}</Text>
          </View>
          <View style={styles.statusBadge}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusText, { color: statusColor }]}>
              {t(`insights.aiReports.status.${item.status}`)}
            </Text>
          </View>
        </View>
        {item.content?.summary ? (
          <Text style={[styles.cardSummary, { color: colors.textSecondary }]} numberOfLines={2}>
            {item.content.summary}
          </Text>
        ) : null}
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => {
    if (isLoading) return null;
    if (tier === 'free') {
      return (
        <View style={styles.freeEmpty}>
          <Text style={styles.freeEmoji}>🤖</Text>
          <Text style={[styles.freeTitle, { color: colors.textPrimary }]}>
            {t('insights.aiReports.premiumRequired')}
          </Text>
          <Text style={[styles.freeMessage, { color: colors.textSecondary }]}>
            {t('insights.aiReports.noneYetHint')}
          </Text>
          <View
            style={[
              styles.lockChip,
              { backgroundColor: colors.cardBackground, borderColor: colors.border },
            ]}
          >
            <Ionicons name="lock-closed" size={14} color={colors.textMuted} />
            <Text style={[styles.lockChipText, { color: colors.textSecondary }]}>
              {t('insights.locked.upgrade')}
            </Text>
          </View>
          <Button
            title={t('insights.locked.upgrade')}
            onPress={() =>
              navigation.navigate('Paywall', { feature: 'activity_analysis_reports_monthly' })
            }
            variant="primary"
            style={styles.freeCta}
          />
        </View>
      );
    }
    return (
      <EmptyState
        icon="sparkles-outline"
        title={t('insights.aiReports.noneYet')}
        message={t('insights.aiReports.noneYetHint')}
      />
    );
  };

  const renderFooter = () => {
    if (!isLoadingMore) return null;
    return <ActivityIndicator color={colors.primary} style={styles.footerLoader} />;
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('insights.aiReports.title')}
        showBack
        onBack={() => navigation.goBack()}
      />

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderCard}
          contentContainerStyle={[styles.listContent, reports.length === 0 && styles.emptyList]}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
            />
          }
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          ListHeaderComponent={
            reports.length > 0 ? (
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                {t('insights.aiReports.subtitle')}
              </Text>
            ) : null
          }
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  subtitle: {
    fontSize: fontSize.sm,
    marginVertical: spacing.sm,
  },
  card: {
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  cardEmoji: {
    fontSize: fontSize.xl,
  },
  cardHeaderText: {
    flex: 1,
  },
  cardDate: {
    fontSize: fontSize.md,
    fontWeight: '600',
  },
  cardMeta: {
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: fontSize.xs,
    fontWeight: '600',
  },
  cardSummary: {
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm * 1.4,
  },
  footerLoader: {
    paddingVertical: spacing.md,
  },
  freeEmpty: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  freeEmoji: {
    fontSize: msFont(64),
    marginBottom: spacing.sm,
  },
  freeTitle: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    textAlign: 'center',
  },
  freeMessage: {
    fontSize: fontSize.md,
    textAlign: 'center',
    lineHeight: fontSize.md * 1.4,
  },
  lockChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  lockChipText: {
    fontSize: fontSize.xs,
    fontWeight: '600',
  },
  freeCta: {
    minWidth: 200,
    marginTop: spacing.sm,
  },
});
