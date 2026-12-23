import { signInWithGoogle } from '../googleSignIn';

const mockSignIn = jest.fn();

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn().mockResolvedValue(true),
    signIn: () => mockSignIn(),
  },
  statusCodes: { SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED' },
}));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { googleWebClientId: 'web-client' } } },
}));
jest.mock('../logger', () => ({ logger: { info: jest.fn(), warn: jest.fn() } }));

describe('signInWithGoogle', () => {
  it('reports a dismissed account picker as a cancellation', async () => {
    mockSignIn.mockResolvedValue({ type: 'cancelled', data: null });

    await expect(signInWithGoogle()).rejects.toMatchObject({ code: 'SIGN_IN_CANCELLED' });
  });

  it('keeps a success without a token as a real error', async () => {
    mockSignIn.mockResolvedValue({ type: 'success', data: { idToken: null } });

    const error = await signInWithGoogle().catch((e) => e);

    expect(error.message).toBe('No ID token received from Google Sign-In');
    expect(error.code).toBeUndefined();
  });

  it('returns the ID token', async () => {
    mockSignIn.mockResolvedValue({ type: 'success', data: { idToken: 'token' } });

    await expect(signInWithGoogle()).resolves.toBe('token');
  });
});
