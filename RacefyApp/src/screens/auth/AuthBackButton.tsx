import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../hooks/useTheme';
import { spacing } from '../../theme';

/** Way out of the auth modal for people who don't know the system back gesture. */
export function AuthBackButton() {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const { colors } = useTheme();

  if (!navigation.canGoBack()) return null;

  return (
    <View style={styles.bar}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
      >
        <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    paddingHorizontal: spacing.sm,
    alignItems: 'flex-start',
  },
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
