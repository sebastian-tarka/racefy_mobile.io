import { Platform } from 'react-native';
import * as Crypto from 'expo-crypto';
import { logger } from './logger';

// Loaded dynamically like Google Sign-In: the native module is missing in Expo Go and in jest.
let AppleAuthentication: typeof import('expo-apple-authentication') | null = null;

try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  AppleAuthentication = require('expo-apple-authentication');
} catch {
  logger.info('auth', 'Apple Authentication native module not available (Expo Go)');
}

/** Error code of a cancelled Apple sheet (`AppleAuthenticationError`). */
export const APPLE_SIGN_IN_CANCELLED = 'ERR_REQUEST_CANCELED';

interface AppleCredential {
  identityToken: string;
  /** Apple gives the name only on the very first sign-in, so it is usually `null`. */
  fullName: string | null;
  /** The raw nonce; Apple got its SHA-256, the API compares both. */
  nonce: string;
}

/** The native module, for the official button (Apple's guidelines require it); `null` when absent. */
export function getAppleAuthModule(): typeof AppleAuthentication {
  return AppleAuthentication;
}

/** Sign in with Apple exists on iOS 13+ only. */
export async function isAppleSignInAvailable(): Promise<boolean> {
  if (Platform.OS !== 'ios' || !AppleAuthentication) return false;
  try {
    return await AppleAuthentication.isAvailableAsync();
  } catch {
    return false;
  }
}

/**
 * Opens the system Apple sheet and returns what `POST /auth/apple` needs.
 * Throws (code `ERR_REQUEST_CANCELED`) when the user closes the sheet.
 */
export async function signInWithApple(): Promise<AppleCredential> {
  if (!AppleAuthentication) {
    throw new Error('Sign in with Apple is not available in Expo Go');
  }

  const nonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);

  const credential = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
    nonce: hashedNonce,
  });

  if (!credential.identityToken) {
    throw new Error('No identity token received from Sign in with Apple');
  }

  const fullName = [credential.fullName?.givenName, credential.fullName?.familyName]
    .filter(Boolean)
    .join(' ')
    .trim();

  return {
    identityToken: credential.identityToken,
    fullName: fullName || null,
    nonce,
  };
}
