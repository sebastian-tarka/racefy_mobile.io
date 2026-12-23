import React, { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Button, Card, ErrorState, Loading, ScreenContainer, ScreenHeader } from '../../components';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { useUnits } from '../../hooks/useUnits';
import { api } from '../../services/api';
import { logger } from '../../services/logger';
import { fontSize, spacing } from '../../theme';
import type { RootStackParamList } from '../../navigation/types';
import type { Race, RaceEdition } from '../../types/api';
import { formatIntlDate } from '../../utils/dateFormat';
import { getErrorMessage, getErrorStatus } from '../../utils/errors';
import { openExternalUrl } from '../../utils/externalLinks';
import { pickEdition } from './pickEdition';
import { Text } from '../../components/ui/Text';

type Props = NativeStackScreenProps<RootStackParamList, 'RaceDetail'>;

/** One race of the public calendar: what a "race moved / cancelled" push is about. */
export function RaceDetailScreen({ navigation, route }: Props) {
  const { slug, editionId } = route.params;
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { isAuthenticated } = useAuth();
  const { formatDistanceShort } = useUnits();

  const [race, setRace] = useState<Race | null>(null);
  const [failure, setFailure] = useState<'unavailable' | 'network' | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setRace(await api.getRace(slug));
      setFailure(null);
    } catch (error) {
      logger.error('api', 'Failed to load race', { slug, error });
      setFailure(getErrorStatus(error) === 404 ? 'unavailable' : 'network');
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  const edition = pickEdition(race?.editions ?? [], editionId);

  const toggleInterest = async (current: RaceEdition) => {
    setSaving(true);
    try {
      const interested = current.viewer?.status === 'interested';
      if (interested) {
        await api.removeRaceInterest(current.id);
      } else {
        await api.setRaceInterest(current.id, 'interested');
      }
      const viewer = interested ? null : { status: 'interested' as const, race_distance_id: null };
      setRace(
        (previous) =>
          previous && {
            ...previous,
            editions: previous.editions?.map((e) => (e.id === current.id ? { ...e, viewer } : e)),
          },
      );
    } catch (error) {
      logger.error('api', 'Failed to save race interest', { editionId: current.id, error });
      Alert.alert(t('common.error'), getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const renderEdition = (current: RaceEdition) => {
    const startsAt = current.starts_at ? new Date(current.starts_at).getTime() : null;
    const upcoming = current.status === 'scheduled' && (startsAt === null || startsAt > Date.now());
    const closesAt = current.registration_closes_at;
    const canRegister = upcoming && (!closesAt || new Date(closesAt).getTime() > Date.now());
    const status = current.viewer?.status;
    const registrationUrl = current.registration_go_url;
    const websiteUrl = current.website_go_url;

    return (
      <>
        <Card style={styles.card}>
          {current.status === 'cancelled' && (
            <Text style={[styles.cancelled, { color: colors.error }]}>{t('race.cancelled')}</Text>
          )}
          {current.starts_at && (
            <Text style={[styles.line, { color: colors.textPrimary }]}>
              {formatIntlDate(current.starts_at, {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                timeZone: current.timezone ?? undefined,
              })}
            </Text>
          )}
          {current.distances?.map((distance) => (
            <View key={distance.id} style={styles.distance}>
              <Text style={[styles.line, { color: colors.textPrimary }]}>{distance.name}</Text>
              {distance.distance_m !== null && (
                <Text style={[styles.line, { color: colors.textSecondary }]}>
                  {formatDistanceShort(distance.distance_m)}
                </Text>
              )}
            </View>
          ))}
        </Card>

        <View style={styles.actions}>
          {(status === 'registered' || status === 'completed') && (
            <Text style={[styles.status, { color: colors.textPrimary }]}>
              {t('race.youAreRegistered')}
            </Text>
          )}
          {canRegister && registrationUrl && (
            <Button title={t('race.register')} onPress={() => openExternalUrl(registrationUrl)} />
          )}
          {upcoming && isAuthenticated && (!status || status === 'interested') && (
            <Button
              title={t(status ? 'race.notInterested' : 'race.interested')}
              variant="outline"
              onPress={() => toggleInterest(current)}
              loading={saving}
              disabled={saving}
            />
          )}
          {websiteUrl && (
            <Button
              title={t('race.website')}
              variant="ghost"
              onPress={() => openExternalUrl(websiteUrl)}
            />
          )}
        </View>
      </>
    );
  };

  return (
    <ScreenContainer>
      <ScreenHeader title={t('race.title')} showBack onBack={() => navigation.goBack()} />
      {!race ? (
        failure ? (
          <ErrorState
            message={t(failure === 'unavailable' ? 'race.unavailable' : 'race.loadFailed')}
            onRetry={failure === 'network' ? load : undefined}
          />
        ) : (
          <Loading fullScreen />
        )
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{race.name}</Text>
          <Text style={[styles.line, { color: colors.textSecondary }]}>
            {[race.city, race.country_code, race.sport_type?.name].filter(Boolean).join(' · ')}
          </Text>
          {edition && renderEdition(edition)}
        </ScrollView>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md },
  title: { fontSize: fontSize.xl, fontWeight: '700', marginBottom: spacing.xs },
  line: { fontSize: fontSize.md, marginBottom: spacing.xs },
  cancelled: { fontSize: fontSize.lg, fontWeight: '700', marginBottom: spacing.sm },
  distance: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  card: { marginVertical: spacing.md },
  actions: { gap: spacing.sm },
  status: { fontSize: fontSize.md, textAlign: 'center' },
});
