import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { spacing, fontSize } from '../../theme';
import { Text } from '../ui/Text';

export type TabType = 'posts' | 'drafts' | 'stats' | 'activities' | 'events';

interface TabConfig {
  label: string;
  value: TabType;
  icon: keyof typeof Ionicons.glyphMap;
  emoji?: string;
}

interface ProfileTabsProps {
  tabs: TabConfig[];
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  useEmoji?: boolean;
}

export function ProfileTabs({ tabs, activeTab, onTabChange, useEmoji = false }: ProfileTabsProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.tabContainer,
        { backgroundColor: colors.cardBackground, borderBottomColor: colors.border },
      ]}
    >
      {tabs.map((tab) => (
        <TouchableOpacity
          key={tab.value}
          style={[styles.tab, activeTab === tab.value && { borderBottomColor: colors.primary }]}
          onPress={() => onTabChange(tab.value)}
        >
          {useEmoji && tab.emoji ? (
            <Text style={styles.tabEmoji}>{tab.emoji}</Text>
          ) : (
            <Ionicons
              name={tab.icon}
              size={20}
              color={activeTab === tab.value ? colors.primary : colors.textSecondary}
            />
          )}
          <Text
            style={[
              styles.tabText,
              { color: activeTab === tab.value ? colors.primary : colors.textSecondary },
            ]}
          >
            {tab.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    gap: 2,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabEmoji: {
    fontSize: fontSize.xl,
    lineHeight: 22,
  },
  tabText: {
    fontSize: fontSize.xs,
    fontWeight: '500',
    textAlign: 'center',
  },
});
