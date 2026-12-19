import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useAppConfig } from '@/api/config';
import { useProgress, type Progress } from '@/api/progress';
import Learn from '@/app/(tabs)/learn';
import { useContent } from '@/content/useContent';
import { parseReleaseBundle } from '@scaffold/content-schema';
import fixture from '../../../../tests/fixtures/content/valid-unit.json';
import { renderWithTheme } from '@/test/renderWithTheme';

jest.mock('@/api/progress', () => ({ useProgress: jest.fn() }));
jest.mock('@/api/config', () => ({ useAppConfig: jest.fn() }));
jest.mock('@/content/useContent', () => ({ useContent: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const mockProgress = useProgress as jest.Mock;
const mockConfig = useAppConfig as jest.Mock;
const mockContent = useContent as jest.Mock;
const noContent = { bundle: null, loading: false, status: 'none_published', refresh: jest.fn() };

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
    mockContent.mockReturnValue(noContent);
  });

  it('lists the units and lessons from the release on the phone, and opens a lesson', async () => {
    const parsed = parseReleaseBundle(
      JSON.stringify({ schemaVersion: 1, release: 1, units: [fixture] }),
      1,
    );
    if (!parsed.ok) throw new Error('fixture should parse');
    mockContent.mockReturnValue({ ...noContent, bundle: parsed.bundle, status: 'up_to_date' });
    mockProgress.mockReturnValue(progress({}));
    await renderWithTheme(<Learn />);
    expect(screen.getByText(fixture.title)).toBeTruthy();
    expect(screen.queryByText('No lessons yet')).toBeNull();
    await fireEvent.press(
      screen.getByRole('button', { name: `Lesson 1: ${fixture.lessons[0]!.title}` }),
    );
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/lesson/[id]',
      params: { id: fixture.lessons[0]!.id },
    });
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
