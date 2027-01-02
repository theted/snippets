import React from 'react';
import { render as renderPlain, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import SnippetDialog from './SnippetDialog';
import SnippetForm from './SnippetForm';
import * as api from '../utils/api';

vi.mock('../utils/api', async () => (await import('../test/mockApi')).createMockApi());

vi.mock('./CodeEditor', () => ({
  default: ({
    id, value, onChange, placeholder,
  }: {
    id?: string; value: string; onChange: (v: string) => void; placeholder?: string;
  }) => React.createElement('textarea', {
    id,
    value,
    placeholder,
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value),
  }),
}));

const facets = {
  total: 9,
  languages: [{ language: 'css', count: 9 }],
  tags: [{ tag: 'layout', count: 5 }, { tag: 'react', count: 3 }, { tag: 'playwright', count: 1 }],
};

const render = (form: React.ReactElement) => renderPlain(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {form}
  </QueryClientProvider>,
);

beforeEach(() => {
  vi.mocked(api.get).mockResolvedValue(facets);
});

test('the dialog is named by what it does', () => {
  const { rerender } = render(<SnippetDialog open onSubmit={vi.fn()} onClose={vi.fn()} />);
  expect(screen.getByRole('dialog', { name: 'Create snippet' })).toBeInTheDocument();

  rerender(
    <QueryClientProvider client={new QueryClient()}>
      <SnippetDialog open isEditing onSubmit={vi.fn()} onClose={vi.fn()} />
    </QueryClientProvider>,
  );
  expect(screen.getByRole('dialog', { name: 'Edit snippet' })).toBeInTheDocument();
});

test('renders all form fields', () => {
  render(<SnippetForm onSubmit={vi.fn()} closeModal={vi.fn()} />);
  expect(screen.getByPlaceholderText('Title')).toBeInTheDocument();
  expect(screen.getByLabelText(/^code$/i)).toBeInTheDocument();
  expect(screen.getByPlaceholderText('Description (optional)')).toBeInTheDocument();
  expect(screen.getByRole('combobox', { name: /language/i })).toBeInTheDocument();
});

test('pre-fills fields from defaultValues', () => {
  render(
    <SnippetForm
      defaultValues={{ title: 'Existing title', content: 'console.log(1)' }}
      onSubmit={vi.fn()}
      closeModal={vi.fn()}
    />,
  );
  expect(screen.getByPlaceholderText('Title')).toHaveValue('Existing title');
  expect(screen.getByLabelText(/^code$/i)).toHaveValue('console.log(1)');
});

test('calls onSubmit with entered form values', async () => {
  const onSubmit = vi.fn();
  const user = userEvent.setup();
  render(<SnippetForm onSubmit={onSubmit} closeModal={vi.fn()} />);

  await user.type(screen.getByPlaceholderText('Title'), 'My Title');
  await user.type(screen.getByLabelText(/^code$/i), 'const x = 1;');
  await user.click(screen.getByRole('button', { name: /^create$/i }));

  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({ title: 'My Title', content: 'const x = 1;' }),
  );
});

test('shows "Update" submit button in edit mode', () => {
  render(<SnippetForm isEditing onSubmit={vi.fn()} closeModal={vi.fn()} />);
  expect(screen.getByRole('button', { name: /^update$/i })).toBeInTheDocument();
});

test('calls closeModal when cancel is clicked', async () => {
  const closeModal = vi.fn();
  const user = userEvent.setup();
  render(<SnippetForm onSubmit={vi.fn()} closeModal={closeModal} />);
  await user.click(screen.getByRole('button', { name: /cancel/i }));
  expect(closeModal).toHaveBeenCalled();
});

// ─── Tags ─────────────────────────────────────────────────────────────────────

const tagField = () => screen.getByRole('combobox', { name: 'Tags' });
const chosenTags = () => screen.queryAllByRole('button', { name: /^remove tag/i })
  .map((button) => button.getAttribute('aria-label')?.replace('Remove tag ', ''));

test('suggests tags in use, the ones that start with the text first', async () => {
  const user = userEvent.setup();
  render(<SnippetForm onSubmit={vi.fn()} closeModal={vi.fn()} />);

  await user.type(tagField(), 'la');
  const options = await screen.findAllByRole('option', { name: /^#/ });
  expect(options.map((option) => option.textContent)).toEqual(['#layout 5', '#playwright 1']);

  await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
  expect(chosenTags()).toEqual(['playwright']);
  expect(tagField()).toHaveValue('');
});

test('turns text into tags on Enter and on commas, and takes them out again', async () => {
  const onSubmit = vi.fn();
  const user = userEvent.setup();
  render(<SnippetForm onSubmit={onSubmit} closeModal={vi.fn()} />);

  await user.type(tagField(), 'Dark Mode{Enter}');
  await user.click(tagField());
  await user.paste('css, #Grid,css,');
  expect(chosenTags()).toEqual(['dark-mode', 'css', 'grid']);
  expect(onSubmit).not.toHaveBeenCalled();

  await user.keyboard('{Backspace}');
  await user.click(screen.getByRole('button', { name: 'Remove tag css' }));
  expect(chosenTags()).toEqual(['dark-mode']);
});

test('Escape closes the suggestions, not the form', async () => {
  const onEscape = vi.fn();
  document.addEventListener('keydown', onEscape);
  const user = userEvent.setup();
  render(<SnippetForm onSubmit={vi.fn()} closeModal={vi.fn()} />);

  await user.type(tagField(), 're');
  await screen.findByRole('option', { name: /react/ });
  onEscape.mockClear();
  await user.keyboard('{Escape}');

  expect(screen.queryByRole('option', { name: /react/ })).not.toBeInTheDocument();
  expect(onEscape).not.toHaveBeenCalled();
  document.removeEventListener('keydown', onEscape);
});

test('saves a tag that was typed but not finished', async () => {
  const onSubmit = vi.fn();
  const user = userEvent.setup();
  render(
    <SnippetForm
      defaultValues={{ title: 'Title', content: 'code', tags: ['css'] }}
      isEditing
      onSubmit={onSubmit}
      closeModal={vi.fn()}
    />,
  );

  await user.type(tagField(), 'New one');
  await user.keyboard('{Control>}{Enter}{/Control}');

  expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ tags: ['css', 'new-one'] }));
});
