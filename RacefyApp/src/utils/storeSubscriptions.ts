import { Alert, Linking, Platform } from 'react-native';
import { logger } from '../services/logger';

const STORE_SUBSCRIPTIONS_URL = {
  ios: 'https://apps.apple.com/account/subscriptions',
  android: 'https://play.google.com/store/account/subscriptions',
};

/** Cancelling and changing plans happens in the store that bills the subscription. */
export function openStoreSubscriptions(errorTitle: string, errorMessage: string) {
  const url = STORE_SUBSCRIPTIONS_URL[Platform.OS === 'ios' ? 'ios' : 'android'];
  Linking.openURL(url).catch((error) => {
    logger.error('general', 'Failed to open subscription management', { error });
    Alert.alert(errorTitle, errorMessage);
  });
}
