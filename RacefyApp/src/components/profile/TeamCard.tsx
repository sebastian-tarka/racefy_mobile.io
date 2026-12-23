import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import { useTheme } from '../../hooks/useTheme';
import { fontSize, spacing } from '../../theme';
import type { Team } from '../../types/api';
import { Text } from '../ui/Text';

interface TeamCardProps {
  team: Team;
  /**
   * This team's place in the monthly volume board. The number is what gives
   * anyone a reason to open the row — without it a team card says only that a
   * team exists.
   */
  standing?: { rank: number; activeMembers: number } | null;
  onPress: () => void;
}

function TeamCardBase({ team, standing, onPress }: TeamCardProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <Card style={styles.card}>
      <TouchableOpacity style={styles.content} onPress={onPress} activeOpacity={0.7}>
        <Avatar uri={team.avatar} variants={team.avatar_variants} name={team.name} size="lg" />
        <View style={styles.info}>
          <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
            {team.name}
          </Text>
          <View style={styles.metaRow}>
            <Ionicons name="star" size={14} color={colors.warning} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
              {team.captain.name}
            </Text>
          </View>
          {standing && (
            <View style={styles.metaRow}>
              <Ionicons name="trophy-outline" size={14} color={colors.warning} />
              <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
                {t('teams.standingMeta', {
                  rank: standing.rank,
                  active: standing.activeMembers,
                })}
              </Text>
            </View>
          )}
          <View style={styles.metaRow}>
            <Ionicons name="people-outline" size={14} color={colors.textMuted} />
            <Text style={[styles.metaText, { color: colors.textMuted }]}>
              {t('teams.membersCount', { count: team.members_count })}
            </Text>
            <Ionicons
              name={team.visibility === 'public' ? 'globe-outline' : 'lock-closed-outline'}
              size={14}
              color={colors.textMuted}
              style={{ marginLeft: spacing.sm }}
            />
            <Text style={[styles.metaText, { color: colors.textMuted }]}>
              {team.visibility === 'public' ? t('teams.public') : t('teams.private')}
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
      </TouchableOpacity>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.sm },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  info: { flex: 1 },
  name: { fontSize: fontSize.md, fontWeight: '700' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  metaText: { fontSize: fontSize.sm },
});

// Memoized: these cards render inside FlatLists; React.memo skips re-renders when props are unchanged.
export const TeamCard = React.memo(TeamCardBase);
