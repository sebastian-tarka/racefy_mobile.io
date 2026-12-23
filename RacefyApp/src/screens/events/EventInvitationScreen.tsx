import React, { useCallback, useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Button, Card, ErrorState, Loading, ScreenContainer, ScreenHeader } from '../../components';
import { useTheme } from '../../hooks/useTheme';
import { api } from '../../services/api';
import { logger } from '../../services/logger';
import { fontSize, spacing } from '../../theme';
import type { RootStackParamList } from '../../navigation/types';
import type { EventInvitation } from '../../types/api';
import { formatDate } from '../../utils/dateFormat';
import { getErrorMessage, getErrorStatus } from '../../utils/errors';
import { Text } from '../../components/ui/Text';

type Props = NativeStackScreenProps<RootStackParamList, 'EventInvitation'>;

/**
 * Preview of an event the viewer was invited to but cannot open yet: they ask the
 * organiser to join, or decline. Reached from the push, the notification list and
 * the e-mail link `/event-invitations/{id}`.
 */
export function EventInvitationScreen({ navigation, route }: Props) {
  const { invitationId } = route.params;
  const { t } = useTranslation();
  const { colors } = useTheme();

  const [invitation, setInvitation] = useState<EventInvitation | null>(null);
  const [failure, setFailure] = useState<'unavailable' | 'network' | null>(null);
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.getEventInvitation(invitationId);
      // A direct invitation is answered on the event page itself, as on the web.
      if (data.kind === 'direct') {
        navigation.replace('EventDetail', { eventId: data.event.id });
        return;
      }
      setInvitation(data);
      setFailure(null);
    } catch (error) {
      logger.error('api', 'Failed to load event invitation', { invitationId, error });
      const status = getErrorStatus(error);
      setFailure(status === 403 || status === 404 ? 'unavailable' : 'network');
    }
  }, [invitationId, navigation]);

  // On focus, not just on mount: the organiser may decide while this screen waits.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const respond = async (action: 'accept' | 'decline') => {
    setBusy(action);
    try {
      if (action === 'accept') {
        setInvitation(await api.acceptEventInvitation(invitationId));
      } else {
        await api.declineEventInvitation(invitationId);
        setInvitation((current) => current && { ...current, status: 'declined' });
      }
    } catch (error) {
      logger.error('api', 'Failed to answer event invitation', { invitationId, action, error });
      Alert.alert(t('common.error'), getErrorMessage(error));
      // The usual cause is that it closed elsewhere — drop the stale buttons.
      await load();
    } finally {
      setBusy(null);
    }
  };

  const event = invitation?.event;

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('eventInvitation.title')}
        showBack
        onBack={() => navigation.goBack()}
      />
      {!invitation || !event ? (
        failure ? (
          <ErrorState
            action={
              failure === 'unavailable'
                ? {
                    title: t('eventInvitation.browseEvents'),
                    onPress: () => navigation.navigate('Main', { screen: 'Events' }),
                  }
                : undefined
            }
            message={t(
              failure === 'unavailable'
                ? 'eventInvitation.unavailable'
                : 'eventInvitation.loadFailed',
            )}
            onRetry={failure === 'network' ? load : undefined}
          />
        ) : (
          <Loading fullScreen />
        )
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Card style={styles.card}>
            {event.cover_image_url && (
              <Image source={{ uri: event.cover_image_url }} style={styles.cover} />
            )}
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {event.title ?? t('eventDetail.untitled')}
            </Text>
            {event.starts_at && (
              <Text style={[styles.line, { color: colors.textSecondary }]}>
                {formatDate(event.starts_at, 'PPp')}
              </Text>
            )}
            {event.sport_type && (
              <Text style={[styles.line, { color: colors.textSecondary }]}>
                {event.sport_type.name}
              </Text>
            )}
            {event.organizer && (
              <Text style={[styles.line, { color: colors.textSecondary }]}>
                {t('eventInvitation.organizer', { name: event.organizer.name })}
              </Text>
            )}
          </Card>

          {invitation.status === 'pending' ? (
            <View style={styles.actions}>
              <Text style={[styles.line, { color: colors.textSecondary }]}>
                {t('eventInvitation.needsApproval')}
              </Text>
              <Button
                title={t('eventInvitation.askToJoin')}
                onPress={() => respond('accept')}
                loading={busy === 'accept'}
                disabled={busy !== null}
              />
              <Button
                title={t('common.decline')}
                variant="outline"
                onPress={() => respond('decline')}
                loading={busy === 'decline'}
                disabled={busy !== null}
              />
            </View>
          ) : (
            <View style={styles.actions}>
              <Text style={[styles.status, { color: colors.textPrimary }]}>
                {t(`eventInvitation.status.${invitation.status}`)}
              </Text>
              {(invitation.status === 'approved' || invitation.status === 'accepted') && (
                <Button
                  title={t('eventInvitation.openEvent')}
                  onPress={() => navigation.navigate('EventDetail', { eventId: event.id })}
                />
              )}
            </View>
          )}
        </ScrollView>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md },
  cover: { width: '100%', aspectRatio: 16 / 9, marginBottom: spacing.md },
  title: { fontSize: fontSize.xl, fontWeight: '700', marginBottom: spacing.sm },
  line: { fontSize: fontSize.md, marginBottom: spacing.xs },
  card: { marginBottom: spacing.md },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
  status: { fontSize: fontSize.md, textAlign: 'center', marginBottom: spacing.sm },
});
