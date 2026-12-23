import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { logger } from '../../services/logger';
import { isGoogleSignInAvailable, statusCodes } from '../../services/googleSignIn';
import {
  APPLE_SIGN_IN_CANCELLED,
  getAppleAuthModule,
  isAppleSignInAvailable,
} from '../../services/appleSignIn';
import { fontSize, spacing } from '../../theme';
import { getErrorCode, getErrorMessage } from '../../utils/errors';
import { Text } from '../ui/Text';

const BUTTON_HEIGHT = 48;

/**
 * "or continue with" divider + Google and Apple buttons, shared by Login and Register.
 * Apple's button is the system one (required by App Store guideline 4.8 / HIG) and only on iOS.
 * Renders nothing when neither provider is available (Expo Go, Android without Google config).
 */
export function SocialSignInSection() {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const { googleSignIn, appleSignIn } = useAuth();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isAppleLoading, setIsAppleLoading] = useState(false);
  const [appleAvailable, setAppleAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    isAppleSignInAvailable().then((available) => {
      if (active) setAppleAvailable(available);
    });
    return () => {
      active = false;
    };
  }, []);

  const googleAvailable = isGoogleSignInAvailable();
  if (!googleAvailable && !appleAvailable) return null;

  const handleGoogle = async () => {
    setIsGoogleLoading(true);
    try {
      await googleSignIn();
    } catch (error) {
      if (getErrorCode(error) === statusCodes.SIGN_IN_CANCELLED) {
        // User cancelled - no alert needed
        return;
      }
      logger.error('auth', 'Google Sign-In error', { error });
      const message = getErrorMessage(error) || t('auth.googleSignInFailedMessage');
      Alert.alert(t('auth.googleSignInFailed'), message);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleApple = async () => {
    setIsAppleLoading(true);
    try {
      await appleSignIn();
    } catch (error) {
      if (getErrorCode(error) === APPLE_SIGN_IN_CANCELLED) {
        return;
      }
      logger.error('auth', 'Apple Sign-In error', { error });
      const message = getErrorMessage(error) || t('auth.appleSignInFailedMessage');
      Alert.alert(t('auth.appleSignInFailed'), message);
    } finally {
      setIsAppleLoading(false);
    }
  };

  const Apple = getAppleAuthModule();

  return (
    <>
      <View style={styles.dividerContainer}>
        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
        <Text style={[styles.dividerText, { color: colors.textSecondary }]}>
          {t('auth.orContinueWith')}
        </Text>
        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
      </View>

      {appleAvailable && Apple && (
        <Apple.AppleAuthenticationButton
          buttonType={Apple.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={
            isDark
              ? Apple.AppleAuthenticationButtonStyle.WHITE
              : Apple.AppleAuthenticationButtonStyle.BLACK
          }
          cornerRadius={12}
          onPress={isAppleLoading ? () => {} : handleApple}
          style={[styles.appleButton, isAppleLoading && styles.loading]}
        />
      )}

      {googleAvailable && (
        <Button
          title={t('auth.continueWithGoogle')}
          onPress={handleGoogle}
          variant="secondary"
          loading={isGoogleLoading}
          fullWidth
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    marginHorizontal: spacing.md,
    fontSize: fontSize.sm,
  },
  appleButton: {
    width: '100%',
    height: BUTTON_HEIGHT,
    marginBottom: spacing.md,
  },
  loading: {
    opacity: 0.5,
  },
});
