import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DeleteConfirmDialog from './DeleteConfirmDialog';

const renderDialog = (props: Partial<{ onConfirm: () => void; onCancel: () => void }> = {}) => render(
  <DeleteConfirmDialog open onConfirm={vi.fn()} onCancel={vi.fn()} {...props} />,
);

test('asks, as a dialog named by the question, with focus on the way out', () => {
  renderDialog();
  expect(screen.getByRole('alertdialog', { name: /delete this snippet/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
});

test('calls onConfirm for Delete', async () => {
  const onConfirm = vi.fn();
  renderDialog({ onConfirm });
  await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

test('calls onCancel for Cancel, the close button and Escape', async () => {
  const onCancel = vi.fn();
  renderDialog({ onCancel });

  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  await userEvent.click(screen.getByRole('button', { name: 'Close' }));
  // The browser turns Escape on a modal dialog into this event.
  fireEvent(screen.getByRole('alertdialog'), new Event('cancel', { cancelable: true }));

  expect(onCancel).toHaveBeenCalledTimes(3);
});
