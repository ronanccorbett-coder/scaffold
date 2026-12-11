import { FriendlyError, toFriendlyMessage } from '@/auth/errors';

describe('friendly sign-in errors', () => {
  it('passes through messages already written for users', () => {
    expect(toFriendlyMessage(new FriendlyError('Plain words.'))).toBe('Plain words.');
  });

  it('turns network failures into a signal message', () => {
    expect(toFriendlyMessage(new TypeError('Network request failed'))).toMatch(/signal/);
  });

  it('never shows raw technical errors', () => {
    expect(toFriendlyMessage(new Error('PGRST116: JSON object requested'))).toBe(
      'Something went wrong signing in. Give it another go.',
    );
  });
});
