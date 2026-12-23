import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  Image,
  ActionSheetIOS,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Input, Button, Avatar, ScreenContainer } from '../../components';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { api } from '../../services/api';
import { logger } from '../../services/logger';
import { fixStorageUrl } from '../../config/api';
import { spacing, fontSize } from '../../theme';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { pickImages } from '../../utils/pickImages';
import { isApiError } from '../../utils/errors';
import { Text } from '../../components/ui/Text';

type Props = NativeStackScreenProps<RootStackParamList, 'EditProfile'>;

interface FormData {
  name: string;
  username: string;
  email: string;
  bio: string;
}

export function EditProfileScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { user, refreshUser } = useAuth();
  const { colors } = useTheme();

  const [formData, setFormData] = useState<FormData>({
    name: user?.name || '',
    username: user?.username || '',
    email: user?.email || '',
    bio: user?.bio || '',
  });
  const [avatarUri, setAvatarUri] = useState<string | null>(
    user?.avatar_url || user?.avatar || null,
  );
  const [backgroundUri, setBackgroundUri] = useState<string | null>(
    user?.background_image_url || null,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  // The API moves the email only with the current password (and signs other devices out).
  // A Google-only account has none: it sets one first, Settings → Change password.
  const [currentPassword, setCurrentPassword] = useState('');
  const hasPassword = user?.has_password !== false;
  const emailChanged = formData.email.trim() !== (user?.email || '');

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        username: user.username || '',
        email: user.email || '',
        bio: user.bio || '',
      });
      setAvatarUri(user.avatar_url || user.avatar || null);
      setBackgroundUri(user.background_image_url || null);
    }
  }, [user]);

  const updateField = <K extends keyof FormData>(field: K, value: FormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = t('editProfile.validation.nameRequired');
    }
    if (!formData.username.trim()) {
      newErrors.username = t('editProfile.validation.usernameRequired');
    } else if (formData.username.length < 3) {
      newErrors.username = t('editProfile.validation.usernameTooShort');
    }
    if (!formData.email.trim()) {
      newErrors.email = t('editProfile.validation.emailRequired');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = t('editProfile.validation.emailInvalid');
    } else if (emailChanged && !hasPassword) {
      newErrors.email = t('editProfile.emailNeedsPassword');
    } else if (emailChanged && !currentPassword) {
      newErrors.current_password = t('settings.currentPasswordRequired');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const isLocalImage = (uri: string | null): boolean => {
    if (!uri) return false;
    return uri.startsWith('file://') || uri.startsWith('content://') || uri.startsWith('/');
  };

  const pickImage = (type: 'avatar' | 'background') => {
    const aspect: [number, number] = type === 'avatar' ? [1, 1] : [16, 9];
    const setImage = type === 'avatar' ? setAvatarUri : setBackgroundUri;

    const launchGalleryForType = async () => {
      const [asset] = await pickImages({
        allowsEditing: true,
        aspect,
        deniedMessage: t('editProfile.permissionDenied'),
      });
      if (asset) setImage(asset.uri);
    };

    const launchCameraForType = async () => {
      const [asset] = await pickImages({
        source: 'camera',
        allowsEditing: true,
        aspect,
        deniedMessage: t('editProfile.cameraPermissionDenied'),
      });
      if (asset) setImage(asset.uri);
    };

    const title =
      type === 'avatar' ? t('editProfile.changeAvatar') : t('editProfile.changeBackground');

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [
            t('common.cancel'),
            t('editProfile.takePhoto'),
            t('editProfile.chooseFromGallery'),
          ],
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) {
            launchCameraForType();
          } else if (buttonIndex === 2) {
            launchGalleryForType();
          }
        },
      );
    } else {
      Alert.alert(title, '', [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('editProfile.takePhoto'), onPress: launchCameraForType },
        { text: t('editProfile.chooseFromGallery'), onPress: launchGalleryForType },
      ]);
    }
  };

  const pickAvatar = () => pickImage('avatar');
  const pickBackground = () => pickImage('background');

  const handleSave = async () => {
    if (!validate()) return;

    setIsLoading(true);
    try {
      // Upload avatar if changed
      if (avatarUri && isLocalImage(avatarUri)) {
        try {
          await api.uploadAvatar(avatarUri);
        } catch (uploadError) {
          logger.error('api', 'Failed to upload avatar', { error: uploadError });
          Alert.alert(t('common.error'), t('editProfile.avatarUploadFailed'));
          setIsLoading(false);
          return;
        }
      }

      // Upload background image if changed
      if (backgroundUri && isLocalImage(backgroundUri)) {
        try {
          await api.uploadBackgroundImage(backgroundUri);
        } catch (uploadError) {
          logger.error('api', 'Failed to upload background image', { error: uploadError });
          Alert.alert(t('common.error'), t('editProfile.backgroundUploadFailed'));
          setIsLoading(false);
          return;
        }
      }

      // Update profile data
      await api.updateProfile({
        name: formData.name,
        username: formData.username,
        email: formData.email,
        bio: formData.bio || undefined,
        ...(emailChanged ? { current_password: currentPassword } : {}),
      });

      // Refresh user data in context
      await refreshUser();

      Alert.alert(t('common.success'), t('editProfile.updateSuccess'));
      navigation.goBack();
    } catch (error) {
      logger.error('api', 'Failed to update profile', { error });

      // Handle validation errors from API
      if (isApiError(error) && error.errors) {
        const fieldErrors = error.errors;
        const apiErrors: Record<string, string> = {};
        Object.keys(fieldErrors).forEach((key) => {
          apiErrors[key] = fieldErrors[key][0];
        });
        setErrors(apiErrors);
      } else {
        Alert.alert(t('common.error'), t('editProfile.updateFailed'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <KeyboardAvoidingView style={styles.keyboardView} behavior="padding">
        <View
          style={[
            styles.header,
            { backgroundColor: colors.cardBackground, borderBottomColor: colors.border },
          ]}
        >
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            {t('editProfile.title')}
          </Text>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Background Image Section */}
          <TouchableOpacity
            onPress={pickBackground}
            style={[styles.backgroundSection, { backgroundColor: colors.primary }]}
          >
            {backgroundUri ? (
              <Image
                source={{
                  uri: isLocalImage(backgroundUri)
                    ? backgroundUri
                    : fixStorageUrl(backgroundUri) || backgroundUri,
                }}
                style={styles.backgroundImage}
              />
            ) : (
              <View style={styles.backgroundPlaceholder}>
                <Ionicons name="image-outline" size={32} color={colors.white} />
              </View>
            )}
            <View style={styles.backgroundOverlay}>
              <Ionicons name="camera" size={20} color={colors.white} />
              <Text style={styles.backgroundOverlayText}>{t('editProfile.changeBackground')}</Text>
            </View>
          </TouchableOpacity>

          {/* Form Fields */}
          <View style={styles.formSection}>
            {/* Avatar Section */}
            <View style={styles.avatarSection}>
              <TouchableOpacity onPress={pickAvatar} style={styles.avatarContainer}>
                {avatarUri ? (
                  <Image
                    source={{
                      uri: isLocalImage(avatarUri)
                        ? avatarUri
                        : fixStorageUrl(avatarUri) || avatarUri,
                    }}
                    style={styles.avatarImage}
                  />
                ) : (
                  <Avatar name={formData.name} size="xxl" />
                )}
                <View
                  style={[
                    styles.cameraButton,
                    { backgroundColor: colors.primary, borderColor: colors.cardBackground },
                  ]}
                >
                  <Ionicons name="camera" size={18} color={colors.white} />
                </View>
              </TouchableOpacity>
              <TouchableOpacity onPress={pickAvatar}>
                <Text style={[styles.changePhotoText, { color: colors.primary }]}>
                  {t('editProfile.changePhoto')}
                </Text>
              </TouchableOpacity>
            </View>

            <Input
              label={t('auth.name')}
              placeholder={t('auth.namePlaceholder')}
              value={formData.name}
              onChangeText={(text) => updateField('name', text)}
              error={errors.name}
              leftIcon="person-outline"
              autoCapitalize="words"
            />

            <Input
              label={t('auth.username')}
              placeholder={t('auth.usernamePlaceholder')}
              value={formData.username}
              onChangeText={(text) =>
                updateField('username', text.toLowerCase().replace(/\s/g, ''))
              }
              error={errors.username}
              leftIcon="at"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Input
              label={t('auth.email')}
              placeholder={t('auth.emailPlaceholder')}
              value={formData.email}
              onChangeText={(text) => updateField('email', text)}
              error={errors.email}
              leftIcon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            {emailChanged && hasPassword && (
              <>
                <Input
                  label={t('settings.currentPassword')}
                  placeholder={t('settings.currentPasswordPlaceholder')}
                  value={currentPassword}
                  onChangeText={(text) => {
                    setCurrentPassword(text);
                    setErrors(({ current_password: _cleared, ...rest }) => rest);
                  }}
                  error={errors.current_password}
                  leftIcon="lock-closed-outline"
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Text style={[styles.hint, { color: colors.textSecondary }]}>
                  {t('editProfile.emailChangePasswordHint')}
                </Text>
              </>
            )}
            {emailChanged && !hasPassword && (
              <Text style={[styles.hint, { color: colors.textSecondary }]}>
                {t('editProfile.emailNeedsPassword')}
              </Text>
            )}

            <View style={styles.bioContainer}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>
                {t('editProfile.bio')}
              </Text>
              <Input
                placeholder={t('editProfile.bioPlaceholder')}
                value={formData.bio}
                onChangeText={(text) => updateField('bio', text)}
                multiline
                numberOfLines={4}
                style={styles.bioInput}
              />
            </View>

            <Button
              title={t('editProfile.saveButton')}
              onPress={handleSave}
              loading={isLoading}
              style={styles.saveButton}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: spacing.xs,
    marginRight: spacing.sm,
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  backgroundSection: {
    height: 150,
    position: 'relative',
    marginBottom: spacing.md,
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
  },
  backgroundPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backgroundOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  backgroundOverlayText: {
    color: '#ffffff',
    fontSize: fontSize.sm,
    fontWeight: '500',
  },
  formSection: {
    paddingHorizontal: spacing.lg,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: spacing.sm,
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  cameraButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  changePhotoText: {
    fontSize: fontSize.md,
    fontWeight: '500',
  },
  bioContainer: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: '500',
    marginBottom: spacing.sm,
  },
  hint: {
    fontSize: fontSize.sm,
    marginBottom: spacing.md,
  },
  bioInput: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  saveButton: {
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
});
