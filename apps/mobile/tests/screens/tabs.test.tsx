import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useProfile } from '@/api/profile';
import Me from '@/app/(tabs)/me';
import Shop from '@/app/(tabs)/shop';
import { renderWithTheme } from '@/test/renderWithTheme';

jest.mock('@/api/profile', () => ({ useProfile: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

describe('Shop tab', () => {
  it('says plainly the shop is not open, with nothing to buy', async () => {
    await renderWithTheme(<Shop />);
    expect(screen.getByText("The shop isn't open yet")).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('Me tab', () => {
  it('shows the empty ute and opens Account', async () => {
    (useProfile as jest.Mock).mockReturnValue({ data: { first_name: 'Sam' } });
    await renderWithTheme(<Me />);
    expect(screen.getByText('Sam')).toBeTruthy();
    expect(screen.getByLabelText('Ute')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Settings and account' }));
    expect(router.push).toHaveBeenCalledWith('/account');
  });
});
