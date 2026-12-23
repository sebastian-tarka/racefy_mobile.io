import React, { useCallback, useState } from 'react';
import {
  Alert,
  DeviceEventEmitter,
  FlatList,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import {
  BottomSheet,
  EmptyState,
  Loading,
  RouteCard,
  ScreenContainer,
  ScreenHeader,
} from '../../components';
import type { BottomSheetOption } from '../../components';
import { useAuth } from '../../hooks/useAuth';
import { useRoutes } from '../../hooks/useRoutes';
import { useSportTypes } from '../../hooks/useSportTypes';
import { useTheme } from '../../hooks/useTheme';
import { borderRadius, fontSize, spacing } from '../../theme';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import type { PlannedRoute } from '../../types/api';
import { Text } from '../../components/ui/Text';

type Props = NativeStackScreenProps<RootStackParamList, 'RouteLibrary'>;

type FilterOption = 'my' | 'popular' | 'nearby';

export function RouteLibraryScreen({ navigation, route: navRoute }: Props) {
  const selectMode = navRoute.params?.selectMode ?? false;
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { user } = useAuth();
  /** Route whose long-press actions are open. */
  const [routeSheet, setRouteSheet] = useState<PlannedRoute | null>(null);
  // `/routes` may omit `sport_type`; the cached catalogue fills the gap so every
  // card shows its sport rather than the generic fallback icon.
  const { getSportById } = useSportTypes();
  const {
    routes,
    isLoading,
    isRefreshing,
    error,
    filter,
    refresh,
    loadMore,
    changeFilter,
    deleteRoute,
  } = useRoutes();

  const filters: { label: string; value: FilterOption }[] = [
    { label: t('routes.filters.my'), value: 'my' },
    { label: t('routes.filters.popular'), value: 'popular' },
    { label: t('routes.filters.nearby'), value: 'nearby' },
  ];

  // The hook loads on mount and again (from page 1) whenever the filter changes.
  const activeFilter: FilterOption = filter;
  const handleFilterChange = changeFilter;

  const handleRoutePress = useCallback(
    (route: PlannedRoute) => {
      if (selectMode) {
        DeviceEventEmitter.emit('route:selected', route.id);
        navigation.goBack();
        return;
      }
      navigation.navigate('RouteDetail', { routeId: route.id });
    },
    [navigation, selectMode],
  );

  const handleDelete = useCallback(
    (routeId: number) => {
      Alert.alert(t('routeDetail.delete'), t('routes.deleteConfirm'), [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteRoute(routeId);
            } catch {
              Alert.alert(t('common.error'), t('routes.deleteFailed'));
            }
          },
        },
      ]);
    },
    [deleteRoute, t],
  );

  // Hand the route to the recording screen as its shadow track. The tab is
  // reused, not pushed, so an activity already running there is untouched —
  // the screen ignores the param mid-recording.
  const handleStartActivity = useCallback(
    (route: PlannedRoute) => {
      navigation.navigate('Main', {
        screen: 'Record',
        params: { preselectedRouteId: route.id },
      });
    },
    [navigation],
  );

  const routeOptions = (route: PlannedRoute): BottomSheetOption[] => {
    const options: BottomSheetOption[] = [
      {
        id: 'start',
        icon: 'play-outline',
        title: t('routes.startActivity'),
        onPress: () => handleStartActivity(route),
      },
    ];
    // Only the owner can delete.
    if (user && route.user_id === user.id) {
      options.push({
        id: 'delete',
        icon: 'trash-outline',
        title: t('routeDetail.delete'),
        color: colors.error,
        onPress: () => handleDelete(route.id),
      });
    }
    return options;
  };

  const renderItem = useCallback(
    ({ item }: { item: PlannedRoute }) => (
      <RouteCard
        route={item}
        sport={item.sport_type ?? getSportById(item.sport_type_id) ?? null}
        onPress={() => handleRoutePress(item)}
        // Picking a route for an event is not the place for a context menu.
        onLongPress={!selectMode ? () => setRouteSheet(item) : undefined}
      />
    ),
    [handleRoutePress, getSportById, selectMode],
  );

  const renderEmpty = () => {
    if (isLoading) return null;
    return (
      <EmptyState
        icon="map-outline"
        title={t('routes.noRoutes')}
        message={t('routes.noRoutesMessage')}
      />
    );
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title={selectMode ? t('routes.selectRoute', 'Select Route') : t('routes.title')}
        showBack
        onBack={() => navigation.goBack()}
        rightAction={
          !selectMode ? (
            <TouchableOpacity
              onPress={() => navigation.navigate('RoutePlanner')}
              style={{ padding: spacing.xs }}
            >
              <Ionicons name="add-circle-outline" size={24} color={colors.primary} />
            </TouchableOpacity>
          ) : undefined
        }
      />

      {/* Filter tabs */}
      <View style={styles.filterContainer}>
        {filters.map((f) => (
          <TouchableOpacity
            key={f.value}
            style={[
              styles.filterTab,
              activeFilter === f.value && { backgroundColor: colors.primary },
            ]}
            onPress={() => handleFilterChange(f.value)}
          >
            <Text
              style={[
                styles.filterText,
                { color: activeFilter === f.value ? colors.onPrimary : colors.textSecondary },
              ]}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={{ color: colors.error }}>{t('routes.failedToLoad')}</Text>
        </View>
      )}

      <FlatList
        data={routes}
        renderItem={renderItem}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        ListFooterComponent={isLoading && routes.length > 0 ? <Loading /> : null}
      />
      <BottomSheet
        visible={routeSheet != null}
        onClose={() => setRouteSheet(null)}
        title={routeSheet?.title}
        options={routeSheet ? routeOptions(routeSheet) : []}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  filterTab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: 'transparent',
  },
  filterText: {
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
    flexGrow: 1,
  },
  errorContainer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
});
