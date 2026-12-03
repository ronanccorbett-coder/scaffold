import { fireEvent, screen } from '@testing-library/react-native';

import Login from '@/app/login';
import { FriendlyError } from '@/auth/errors';
import { signInWithGoogle } from '@/auth/google';
import { renderWithTheme } from '@/test/renderWithTheme';

jest.mock('@/auth/google', () => ({ signInWithGoogle: jest.fn() }));
jest.mock('@/lib/monitoring', () => ({ reportError: jest.fn() }));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

const mockSignIn = signInWithGoogle as jest.MockedFunction<typeof signInWithGoogle>;

describe('Log in screen', () => {
  beforeEach(() => mockSignIn.mockReset());

  it('starts Google sign-in when the button is pressed', async () => {
    mockSignIn.mockResolvedValue('signed_in');
    await renderWithTheme(<Login />);
    await fireEvent.press(screen.getByRole('button', { name: 'Continue with Google' }));
    expect(mockSignIn).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows nothing scary when the user closes the Google pop-up', async () => {
    mockSignIn.mockResolvedValue('cancelled');
    await renderWithTheme(<Login />);
    await fireEvent.press(screen.getByRole('button', { name: 'Continue with Google' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeTruthy();
  });

  it('shows a friendly error when sign-in fails', async () => {
    mockSignIn.mockRejectedValue(new FriendlyError("Google didn't let you in that time."));
    await renderWithTheme(<Login />);
    await fireEvent.press(screen.getByRole('button', { name: 'Continue with Google' }));
    expect(screen.getByText("Google didn't let you in that time.")).toBeTruthy();
  });
});
