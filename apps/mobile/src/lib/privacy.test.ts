import { scrubProps, scrubText } from './privacy';

describe('privacy scrubbing', () => {
  it('masks email addresses in free text', () => {
    expect(scrubText('code sent to sam@example.co.nz ok')).toBe('code sent to [email] ok');
  });

  it('drops identifying keys and keeps the rest', () => {
    expect(
      scrubProps({ email: 'a@b.nz', first_name: 'Sam', lesson_id: 'gst-1', accuracy: 1 }),
    ).toEqual({ lesson_id: 'gst-1', accuracy: 1 });
  });
});
