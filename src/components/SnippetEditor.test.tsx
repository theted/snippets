import { useState } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import SnippetDialog from './SnippetDialog';
import SnippetEditor from './SnippetEditor';
import * as api from '../utils/api';
import type { Snippet, SnippetId } from '../types';

vi.mock('../utils/api', async () => (await import('../test/mockApi')).createMockApi());

const snippets: Record<string, Partial<Snippet>> = {
  'snippets/1': { id: 1, title: 'First', content: 'one', language: 'javascript', tags: [] },
  'snippets/2': { id: 2, title: 'Second', content: 'two', language: 'javascript', tags: [] },
};

const Page = () => {
  const [id, setId] = useState<SnippetId | null>(null);
  return (
    <>
      <button onClick={() => setId(1)}>Edit first</button>
      <button onClick={() => setId(2)}>Edit second</button>
      <SnippetEditor snippetId={id} onSnippetIdChange={setId} />
    </>
  );
};

const renderPage = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <Page />
  </QueryClientProvider>,
);

const title = () => screen.findByRole('textbox', { name: 'Title' });
const retype = async (user: ReturnType<typeof userEvent.setup>, text: string) => {
  const field = await title();
  await user.clear(field);
  await user.type(field, text);
};
const saved = () => vi.mocked(api.update).mock.calls.map(([path, data]) => [path, (data as Snippet).title]);

beforeEach(() => {
  vi.mocked(api.update).mockReset();
  vi.mocked(api.get).mockImplementation(async (path: string) => snippets[path] ?? { total: 0, languages: [], tags: [] });
});

test('a failed save comes back with what was typed, and why', async () => {
  const user = userEvent.setup();
  vi.mocked(api.update).mockRejectedValue(new Error('offline'));
  renderPage();

  await user.click(screen.getByText('Edit first'));
  await retype(user, 'First, edited');
  await user.click(screen.getByRole('button', { name: 'Update' }));

  expect(await screen.findByText('Save failed: offline')).toBeInTheDocument();
  expect(await title()).toHaveValue('First, edited');
});

test('a save that fails while another snippet is edited waits for it, and neither is mixed up', async () => {
  const user = userEvent.setup();
  let fail = (_: Error) => {};
  vi.mocked(api.update).mockImplementationOnce(() => new Promise((_, reject) => { fail = reject; }));
  vi.mocked(api.update).mockResolvedValue({});
  renderPage();

  await user.click(screen.getByText('Edit first'));
  await retype(user, 'First, edited');
  await user.click(screen.getByRole('button', { name: 'Update' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  await user.click(screen.getByText('Edit second'));
  await waitFor(async () => expect(await title()).toHaveValue('Second'));
  await retype(user, 'Second, edited');
  fail(new Error('offline'));
  await new Promise((resolve) => { setTimeout(resolve, 50); });
  expect(await title()).toHaveValue('Second, edited');
  expect(screen.queryByText(/Save failed/)).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Update' }));
  expect(await screen.findByText('Save failed: offline')).toBeInTheDocument();
  expect(await title()).toHaveValue('First, edited');
  await user.click(screen.getByRole('button', { name: 'Update' }));

  await waitFor(() => expect(saved()).toEqual([
    ['snippets/1', 'First, edited'],
    ['snippets/2', 'Second, edited'],
    ['snippets/1', 'First, edited'],
  ]));
});

test('two forms in the page each have labels of their own', () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SnippetDialog open={false} onSubmit={vi.fn()} onClose={vi.fn()} />
      <SnippetDialog open isEditing onSubmit={vi.fn()} onClose={vi.fn()} />
    </QueryClientProvider>,
  );
  const dialog = screen.getByRole('dialog', { name: 'Edit snippet' });
  const field = within(dialog).getByPlaceholderText('Title');
  expect(document.querySelector(`label[for="${CSS.escape(field.id)}"]`)?.closest('dialog')).toBe(dialog);
  expect(document.querySelectorAll(`[id="${field.id}"]`)).toHaveLength(1);
});
