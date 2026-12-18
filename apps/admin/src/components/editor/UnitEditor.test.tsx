import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { newUnit, type DraftUnit } from '@/lib/editor/document';

import { UnitEditor } from './UnitEditor';

const saveUnit = jest.fn();
jest.mock('@/app/(admin)/units/actions', () => ({
  saveUnit: (...args: unknown[]) => saveUnit(...args),
}));
const refresh = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

function seeded() {
  let s = 3;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const fresh = (): DraftUnit => newUnit('GST basics', 'money-basics', '2026-12-01', seeded());

function renderEditor(props: Partial<React.ComponentProps<typeof UnitEditor>> = {}) {
  render(
    <UnitEditor
      initialDoc={fresh()}
      initialHash="hash-1"
      status="draft"
      live={false}
      canEdit
      {...props}
    />,
  );
  return userEvent.setup();
}

const outline = () => screen.getByRole('navigation', { name: 'Unit outline' });

beforeEach(() => {
  saveUnit.mockReset();
  refresh.mockReset();
  jest.spyOn(window, 'confirm').mockReturnValue(true);
});

it('shows what is unfinished, and Save is off until something changes', () => {
  renderEditor();
  expect(screen.getByText(/1 thing to fix/)).toBeTruthy();
  expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByText(/Lesson 1 › Exercise 1 › body/)).toBeTruthy();
});

it('write a teaching card: problem clears and the phone preview shows it', async () => {
  const user = renderEditor();
  await user.click(within(outline()).getByRole('button', { name: /Teaching card/ }));
  expect(screen.getByText(/Finish this card to preview it/)).toBeTruthy();
  await user.type(screen.getByLabelText('Teaching text'), 'GST is a tax on most sales.');
  expect(screen.getByText(/No problems/)).toBeTruthy();
  const phone = screen.getByRole('region', { name: 'Card preview' });
  expect(within(phone).getByText('GST is a tax on most sales.')).toBeTruthy();
  expect(screen.getByText('7/40 words')).toBeTruthy();
});

it('flags banned wording as you type', async () => {
  const user = renderEditor();
  await user.click(within(outline()).getByRole('button', { name: /Teaching card/ }));
  await user.type(screen.getByLabelText('Teaching text'), 'Our advice is to register.');
  expect(screen.getAllByText(/never gives advice/).length).toBeGreaterThan(0);
});

it('adds a card of a chosen type after the selected one', async () => {
  const user = renderEditor();
  await user.click(within(outline()).getByRole('button', { name: /Teaching card/ }));
  await user.click(screen.getByRole('button', { name: 'Add card' }));
  await user.click(screen.getByRole('button', { name: 'True or false' }));
  expect(screen.getByRole('heading', { name: 'True or false' })).toBeTruthy();
  expect(within(outline()).getAllByRole('listitem')).toHaveLength(2);
});

it('saves with the version it started from, then the next save uses the new one', async () => {
  saveUnit.mockResolvedValueOnce({ ok: true, value: 'hash-2' });
  saveUnit.mockResolvedValueOnce({ ok: true, value: 'hash-3' });
  const user = renderEditor();
  await user.type(screen.getByLabelText('Title'), '!');
  expect(screen.getByText(/Unsaved changes/)).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(saveUnit).toHaveBeenCalledWith(
    expect.objectContaining({ title: 'GST basics!' }),
    'hash-1',
  );
  expect(await screen.findByText(/All changes saved/)).toBeTruthy();

  await user.type(screen.getByLabelText('Title'), '!');
  await user.keyboard('{Meta>}s{/Meta}');
  expect(saveUnit).toHaveBeenLastCalledWith(expect.anything(), 'hash-2');
});

it("if someone else saved first, says so and keeps the author's changes", async () => {
  saveUnit.mockResolvedValue({
    ok: false,
    kind: 'conflict',
    message: 'Someone else changed this unit since you opened it. Reload to see their changes.',
  });
  const user = renderEditor();
  await user.type(screen.getByLabelText('Title'), '!');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByRole('alert')).toBeTruthy();
  expect(screen.getByText(/Unsaved changes/)).toBeTruthy();
  expect((screen.getByLabelText('Title') as HTMLInputElement).value).toBe('GST basics!');
  await user.click(screen.getByRole('button', { name: 'Reload the latest version' }));
  expect(window.confirm).toHaveBeenCalled();
  expect(refresh).toHaveBeenCalled();
});

it('warns that editing an approved unit sends it back to draft', async () => {
  saveUnit.mockResolvedValue({ ok: true, value: 'hash-2' });
  const user = renderEditor({ status: 'approved' });
  expect(screen.getByText(/Saving a change sends it back to draft/)).toBeTruthy();
  await user.type(screen.getByLabelText('Title'), '!');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Draft')).toBeTruthy();
});

it('is read-only for people who are not authors', () => {
  renderEditor({ canEdit: false });
  expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Add card' })).toBeNull();
  // Inputs inside a disabled <fieldset> are disabled by the browser.
  expect(screen.getByLabelText('Title').matches(':disabled')).toBe(true);
});

it('plays a finished lesson in a phone-sized overlay', async () => {
  const unit = fresh();
  unit.lessons[0]!.exercises[0]!.body = 'GST is a tax on most sales.';
  const user = renderEditor({ initialDoc: unit });
  await user.click(screen.getByRole('button', { name: 'Play lesson 1' }));
  const dialog = screen.getByRole('dialog');
  await user.click(within(dialog).getByRole('button', { name: 'Continue' }));
  expect(within(dialog).getByText('Lesson complete')).toBeTruthy();
});

it('Play is off while the lesson has problems', () => {
  renderEditor();
  expect(
    (screen.getByRole('button', { name: 'Play lesson 1' }) as HTMLButtonElement).disabled,
  ).toBe(true);
});
