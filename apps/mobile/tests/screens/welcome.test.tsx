import { fireEvent, screen } from '@testing-library/react-native';

import Welcome from '@/app/index';
import { useAuth } from '@/auth/AuthProvider';
import { renderWithTheme } from '@/test/renderWithTheme';

jest.mock('@/auth/AuthProvider', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/monitoring', () => ({ reportError: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const startAsGuest = jest.fn();

describe('Welcome screen', () => {
  beforeEach(() => {
    startAsGuest.mockReset();
    (useAuth as jest.Mock).mockReturnValue({ startAsGuest });
  });

  it('shows the tagline and both actions', async () => {
    await renderWithTheme(<Welcome />);
    expect(screen.getByText('Money skills for the trades. 3 minutes a day.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Get started' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'I already have an account' })).toBeTruthy();
  });

  it('Get started creates a guest account', async () => {
    startAsGuest.mockResolvedValue(undefined);
    await renderWithTheme(<Welcome />);
    await fireEvent.press(screen.getByRole('button', { name: 'Get started' }));
    expect(startAsGuest).toHaveBeenCalledTimes(1);
  });

  it('shows a friendly error if the guest account cannot be created', async () => {
    startAsGuest.mockRejectedValue(new Error('Network request failed'));
    await renderWithTheme(<Welcome />);
    await fireEvent.press(screen.getByRole('button', { name: 'Get started' }));
    expect(
      screen.getByText("Can't reach the server. Check your signal and try again."),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Get started' })).toBeTruthy();
  });
});
