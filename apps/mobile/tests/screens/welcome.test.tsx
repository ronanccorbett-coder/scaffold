import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithTheme } from '@/test/renderWithTheme';

import Welcome from '@/app/index';

describe('Welcome screen', () => {
  it('shows the tagline and both actions', async () => {
    await renderWithTheme(<Welcome />);
    expect(screen.getByText('Money skills for the trades. 3 minutes a day.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Get started' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'I already have an account' })).toBeTruthy();
  });

  it('says plainly that sign-up is not built yet instead of pretending', async () => {
    await renderWithTheme(<Welcome />);
    expect(screen.queryByText(/Not built yet/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Get started' }));
    expect(screen.getByText(/Not built yet/)).toBeTruthy();
  });
});
