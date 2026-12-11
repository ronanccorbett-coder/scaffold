import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useAppConfig } from '@/api/config';
import { useProgress, type Progress } from '@/api/progress';
import Learn from '@/app/(tabs)/learn';
import { renderWithTheme } from '@/test/renderWithTheme';

jest.mock('@/api/progress', () => ({ useProgress: jest.fn() }));
jest.mock('@/api/config', () => ({ useAppConfig: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const mockProgress = useProgress as jest.Mock;
const mockConfig = useAppConfig as jest.Mock;

function progress(data: Partial<Progress>) {
  return {
    isPending: false,
    isError: false,
    data: {
      xpTotal: 0,
      currentStreak: 0,
      longestStreak: 0,
      freezesHeld: 0,
      doneToday: false,
      ...data,
    },
  };
}

describe('Learn screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockConfig.mockReturnValue({ shopEnabled: false });
  });

  it('shows the XP and streak the server returned', async () => {
    mockProgress.mockReturnValue(progress({ xpTotal: 45, currentStreak: 3, freezesHeld: 1 }));
    await renderWithTheme(<Learn />);
    expect(screen.getByLabelText('45 XP')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByText('days streak')).toBeTruthy();
    expect(screen.getByText('1 streak freeze')).toBeTruthy();
  });

  it('a brand-new user sees a 0 streak and no lessons, not made-up content', async () => {
    mockProgress.mockReturnValue(progress({}));
    await renderWithTheme(<Learn />);
    expect(screen.getByText('Your streak starts with your first lesson.')).toBeTruthy();
    expect(screen.getByText('No lessons yet')).toBeTruthy();
  });

  it('opens streak details from the streak', async () => {
    mockProgress.mockReturnValue(progress({ currentStreak: 2 }));
    await renderWithTheme(<Learn />);
    await fireEvent.press(screen.getByRole('button', { name: /Streak: 2 days/ }));
    expect(router.push).toHaveBeenCalledWith('/streak');
  });

  it('has a settings button when the shop is off (no tab bar)', async () => {
    mockProgress.mockReturnValue(progress({}));
    await renderWithTheme(<Learn />);
    await fireEvent.press(screen.getByRole('button', { name: 'Settings and account' }));
    expect(router.push).toHaveBeenCalledWith('/account');
  });

  it('hides the settings button when the shop is on (Me tab has it)', async () => {
    mockConfig.mockReturnValue({ shopEnabled: true });
    mockProgress.mockReturnValue(progress({}));
    await renderWithTheme(<Learn />);
    expect(screen.queryByRole('button', { name: 'Settings and account' })).toBeNull();
  });

  it('shows a friendly error with retry when progress fails to load', async () => {
    const refetch = jest.fn();
    mockProgress.mockReturnValue({
      isPending: false,
      isError: true,
      error: new Error('boom'),
      refetch,
    });
    await renderWithTheme(<Learn />);
    expect(screen.getByText("We couldn't load your streak. Give it another go.")).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalled();
  });
});
