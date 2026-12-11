import { fireEvent, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { useProfile } from '@/api/profile';
import Account from '@/app/account';
import { useAuth } from '@/auth/AuthProvider';
import { FriendlyError } from '@/auth/errors';
import { GOOGLE_ALREADY_USED, signInWithGoogle } from '@/auth/google';
import { renderWithTheme } from '@/test/renderWithTheme';

jest.mock('@/auth/AuthProvider', () => ({ useAuth: jest.fn() }));
jest.mock('@/api/profile', () => ({ useProfile: jest.fn() }));
jest.mock('@/auth/google', () => ({
  ...jest.requireActual('@/auth/google'),
  signInWithGoogle: jest.fn(),
}));
jest.mock('@/lib/monitoring', () => ({ reportError: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const signOut = jest.fn();
const deleteAccount = jest.fn();
const mockGoogle = signInWithGoogle as jest.Mock;

function asUser(isGuest: boolean) {
  (useAuth as jest.Mock).mockReturnValue({
    isGuest,
    signOut,
    deleteAccount,
    session: {
      user: {
        email: isGuest ? undefined : 'sam@example.com',
        app_metadata: { providers: isGuest ? ['anonymous'] : ['google'] },
      },
    },
  });
}

describe('Account screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useProfile as jest.Mock).mockReturnValue({ data: { first_name: 'Sam', is_adult: true } });
  });

  it('a guest can save their progress with Google (linking, not a new account)', async () => {
    asUser(true);
    mockGoogle.mockResolvedValue('signed_in');
    await renderWithTheme(<Account />);
    expect(screen.getByText("You're using Scaffold as a guest")).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Log out' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Save with Google' }));
    expect(mockGoogle).toHaveBeenCalledWith('link');
  });

  it('explains when the Google account already has a Scaffold account', async () => {
    asUser(true);
    mockGoogle.mockRejectedValue(new FriendlyError(GOOGLE_ALREADY_USED));
    await renderWithTheme(<Account />);
    await fireEvent.press(screen.getByRole('button', { name: 'Save with Google' }));
    expect(screen.getByText(GOOGLE_ALREADY_USED)).toBeTruthy();
  });

  it('a signed-in user sees how they signed in and can log out', async () => {
    asUser(false);
    await renderWithTheme(<Account />);
    expect(screen.getByText('Google')).toBeTruthy();
    expect(screen.getByText('sam@example.com')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Log out' }));
    expect(signOut).toHaveBeenCalled();
  });

  it('Delete account asks first, and only deletes after confirming', async () => {
    asUser(false);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await renderWithTheme(<Account />);
    await fireEvent.press(screen.getByRole('button', { name: 'Delete account' }));
    expect(deleteAccount).not.toHaveBeenCalled();
    const buttons = alert.mock.calls[0]?.[2] ?? [];
    const destructive = buttons.find((b) => b.style === 'destructive');
    destructive?.onPress?.();
    expect(deleteAccount).toHaveBeenCalledTimes(1);
  });

  it('opens name editing', async () => {
    asUser(false);
    const { router } = jest.requireMock<{ router: { push: jest.Mock } }>('expo-router');
    await renderWithTheme(<Account />);
    await fireEvent.press(screen.getByRole('button', { name: /Name: Sam/ }));
    expect(router.push).toHaveBeenCalledWith('/edit-name');
  });
});
