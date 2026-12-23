import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, Alert, Switch, Platform, ScrollView } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useTheme } from '../../hooks';
import {
  ScreenContainer,
  ScreenHeader,
  Input,
  Button,
  Card,
  Loading,
  ErrorState,
} from '../../components';
import { spacing, fontSize } from '../../theme';
import { api } from '../../services/api';
import { emitRefresh } from '../../services/refreshEvents';
import { Text } from '../../components/ui/Text';

type Props = NativeStackScreenProps<RootStackParamList, 'TeamForm'>;

export function TeamFormScreen({ route, navigation }: Props) {
  const slug = route.params?.slug;
  const isEdit = !!slug;
  const { t } = useTranslation();
  const { colors } = useTheme();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  /** Id of the team being edited — known once it is loaded. */
  const [teamId, setTeamId] = useState<number | null>(null);
  const [isFetching, setIsFetching] = useState(isEdit);
  const [fetchError, setFetchError] = useState(false);

  // Edit starts from the saved values: an empty form would overwrite them on save.
  const fetchTeam = useCallback(async () => {
    if (!slug) return;
    setIsFetching(true);
    setFetchError(false);
    try {
      const team = await api.getTeam(slug);
      setTeamId(team.id);
      setName(team.name);
      setDescription(team.description ?? '');
      setIsPublic(team.visibility === 'public');
    } catch {
      setFetchError(true);
    } finally {
      setIsFetching(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchTeam();
  }, [fetchTeam]);

  const handleSubmit = useCallback(async () => {
    if (!name.trim()) {
      Alert.alert(t('common.error'), t('teams.nameRequired'));
      return;
    }
    setIsLoading(true);
    try {
      const data = {
        name: name.trim(),
        description: description.trim() || undefined,
        visibility: (isPublic ? 'public' : 'private') as 'public' | 'private',
      };

      if (teamId) {
        await api.updateTeam(teamId, data);
        Alert.alert(t('common.success'), t('teams.teamUpdated'));
      } else {
        await api.createTeam(data);
        Alert.alert(t('common.success'), t('teams.teamCreated'));
      }
      emitRefresh('teams');
      navigation.goBack();
    } catch {
      Alert.alert(t('common.error'), t('common.tryAgain'));
    } finally {
      setIsLoading(false);
    }
  }, [name, description, isPublic, teamId, navigation, t]);

  const header = (
    <ScreenHeader
      title={isEdit ? t('teams.editTeam') : t('teams.createNewTeam')}
      showBack
      onBack={() => navigation.goBack()}
    />
  );

  if (isEdit && (isFetching || fetchError)) {
    return (
      <ScreenContainer>
        {header}
        {isFetching ? (
          <Loading fullScreen message={t('common.loading')} />
        ) : (
          <ErrorState message={t('teams.failedToLoad')} onRetry={fetchTeam} />
        )}
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      {header}

      <KeyboardAvoidingView
        style={styles.flex}
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Card style={styles.card}>
            <Input
              label={t('teams.teamName')}
              placeholder={t('teams.teamNamePlaceholder')}
              value={name}
              onChangeText={setName}
              maxLength={100}
            />

            <Input
              label={t('teams.teamDescription')}
              placeholder={t('teams.teamDescriptionPlaceholder')}
              value={description}
              onChangeText={setDescription}
              maxLength={1000}
              multiline
              numberOfLines={4}
            />

            <View style={styles.switchRow}>
              <View style={styles.switchInfo}>
                <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>
                  {t('teams.teamVisibility')}
                </Text>
                <Text style={[styles.switchHint, { color: colors.textMuted }]}>
                  {isPublic ? t('teams.publicDescription') : t('teams.privateDescription')}
                </Text>
              </View>
              <Switch
                value={isPublic}
                onValueChange={setIsPublic}
                trackColor={{ false: colors.border, true: colors.primary + '80' }}
                thumbColor={isPublic ? colors.primary : colors.textMuted}
              />
            </View>
          </Card>

          <Button
            title={isEdit ? t('teams.editTeam') : t('teams.createTeam')}
            onPress={handleSubmit}
            loading={isLoading}
            disabled={!name.trim()}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { padding: spacing.md, gap: spacing.md },
  card: { gap: spacing.md },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  switchInfo: { flex: 1, marginRight: spacing.md },
  switchLabel: { fontSize: fontSize.md, fontWeight: '600' },
  switchHint: { fontSize: fontSize.xs, marginTop: 2 },
});
