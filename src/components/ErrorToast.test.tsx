import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ErrorToast from './ErrorToast';

test('shows nothing without a message', () => {
  render(<ErrorToast message={null} />);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('announces the message as an alert', async () => {
  render(<ErrorToast message="Save failed" />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Save failed');
});

test('can be dismissed, and comes back for a later failure', async () => {
  const onDismiss = vi.fn();
  const user = userEvent.setup();
  const { rerender } = render(<ErrorToast message="Fail" onDismiss={onDismiss} />);

  await user.click(await screen.findByRole('button', { name: 'Dismiss' }));
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('alert')).toHaveAttribute('data-open', 'false');

  rerender(<ErrorToast message={null} />);
  rerender(<ErrorToast message="Fail" />);
  expect(screen.getByRole('alert')).toHaveAttribute('data-open', 'true');
});
