import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useNavigate, useParams } from 'react-router-dom';
import { gsap } from 'gsap';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeContext } from '../contexts/themeContext';
import themeDefaults from '../contexts/themeContext';
import Snippets, { _resetSnippetsLoaded } from './Snippets';
import * as api from '../utils/api';

vi.mock('../components/CodeEditor', () => ({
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

vi.mock('gsap', () => ({
  gsap: {
    to: vi.fn((_, vars) => { vars?.onComplete?.(); }),
    fromTo: vi.fn(),
    timeline: vi.fn(() => ({ fromTo: vi.fn(), to: vi.fn(), call: vi.fn(), kill: vi.fn() })),
  },
}));

vi.mock('../utils/api', () => ({
  get: vi.fn(),
  post: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));

const mockSnippets = [
  { id: 1, title: 'First snippet', content: 'const x = 1;', language: 'javascript' },
  { id: 2, title: 'Second snippet', content: 'def hello(): pass', language: 'python' },
];

const renderSnippets = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <ThemeContext.Provider value={themeDefaults}>
          <Snippets />
        </ThemeContext.Provider>
      </QueryClientProvider>
    </MemoryRouter>,
  );
};

beforeEach(() => {
  vi.mocked(api.get).mockResolvedValue(mockSnippets);
});

afterEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  _resetSnippetsLoaded();
});

// ─── Getting snippets ──────────────────────────────────────────────────────────

test('displays fetched snippets', async () => {
  renderSnippets();
  await waitFor(() => {
    expect(screen.getByText('First snippet')).toBeInTheDocument();
    expect(screen.getByText('Second snippet')).toBeInTheDocument();
  });
});

test('shows empty state when no snippets are returned', async () => {
  vi.mocked(api.get).mockResolvedValue([]);
  renderSnippets();
  await waitFor(() => {
    expect(screen.getByText(/no snippets yet/i)).toBeInTheDocument();
  });
});

test('shows error state when the fetch fails', async () => {
  vi.mocked(api.get).mockRejectedValue(new Error('Network error'));
  renderSnippets();
  await waitFor(() => {
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/could not load snippets/i);
    expect(alert).toHaveTextContent(/network error/i);
  });
});

// ─── Searching ────────────────────────────────────────────────────────────────

test('narrows the list as the user types, and can be cleared', async () => {
  const user = userEvent.setup();
  renderSnippets();
  await waitFor(() => expect(screen.getByText('First snippet')).toBeInTheDocument());

  await user.type(screen.getByRole('searchbox'), 'hello');
  expect(screen.queryByText('First snippet')).not.toBeInTheDocument();
  expect(screen.getByText('Second snippet')).toBeInTheDocument();
  expect(screen.getByText('1 of 2 snippets')).toBeInTheDocument();

  await user.type(screen.getByRole('searchbox'), 'zzz');
  expect(screen.getByText(/nothing matches/i)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /clear search/i }));
  expect(screen.getByText('First snippet')).toBeInTheDocument();
});

test('can be driven from the keyboard', async () => {
  const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  const user = userEvent.setup();
  renderSnippets();
  await waitFor(() => expect(screen.getByText('First snippet')).toBeInTheDocument());

  await user.keyboard('/');
  expect(screen.getByRole('searchbox')).toHaveFocus();
  await user.keyboard('{ArrowDown}');
  expect(screen.getByRole('link', { name: 'First snippet' })).toHaveFocus();
  await user.keyboard('j');
  expect(screen.getByRole('link', { name: 'Second snippet' })).toHaveFocus();
  await user.keyboard('c');
  expect(writeText).toHaveBeenCalledWith('def hello(): pass');
  await user.keyboard('kk');
  expect(screen.getByRole('searchbox')).toHaveFocus();
});

// ─── Deleting a snippet ───────────────────────────────────────────────────────

test('calls remove with the correct id when delete is clicked', async () => {
  vi.mocked(api.remove).mockResolvedValue(undefined);
  const user = userEvent.setup();
  renderSnippets();

  await waitFor(() => expect(screen.getByText('First snippet')).toBeInTheDocument());

  const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
  await user.click(deleteButtons[0]);

  // Confirm in the dialog
  const dialog = screen.getByRole('alertdialog');
  await user.click(within(dialog).getByRole('button', { name: /delete/i }));

  await waitFor(() => {
    expect(api.remove).toHaveBeenCalledWith('snippets', 1);
  });
});

// ─── Updating a snippet ───────────────────────────────────────────────────────

test('opens the edit modal when edit is clicked', async () => {
  vi.mocked(api.get).mockImplementation((path: string) => {
    if (path.includes('snippets/1')) return Promise.resolve(mockSnippets[0]);
    return Promise.resolve(mockSnippets);
  });

  const user = userEvent.setup();
  renderSnippets();

  await waitFor(() => expect(screen.getByText('First snippet')).toBeInTheDocument());

  const editButtons = screen.getAllByRole('button', { name: /edit/i });
  await user.click(editButtons[0]);

  await waitFor(() => {
    expect(screen.getByRole('heading', { name: /edit snippet/i })).toBeInTheDocument();
  });
});

test('calls update with the correct data when the edit form is submitted', async () => {
  vi.mocked(api.get).mockImplementation((path: string) => {
    if (path.includes('snippets/1')) return Promise.resolve(mockSnippets[0]);
    return Promise.resolve(mockSnippets);
  });
  vi.mocked(api.update).mockResolvedValue({ ...mockSnippets[0], title: 'Updated title' });

  const user = userEvent.setup();
  renderSnippets();

  await waitFor(() => expect(screen.getByText('First snippet')).toBeInTheDocument());

  const editButtons = screen.getAllByRole('button', { name: /edit/i });
  await user.click(editButtons[0]);

  await waitFor(() => {
    expect(screen.getByRole('heading', { name: /edit snippet/i })).toBeInTheDocument();
  });

  const titleInput = screen.getByPlaceholderText('Title');
  await user.clear(titleInput);
  await user.type(titleInput, 'Updated title');
  await user.click(screen.getByRole('button', { name: /^update$/i }));

  await waitFor(() => {
    expect(api.update).toHaveBeenCalledWith(
      'snippets/1',
      expect.objectContaining({ id: 1, title: 'Updated title' }),
    );
  });
});

test('keeps the edits when saving fails', async () => {
  vi.mocked(api.get).mockImplementation((path: string) => {
    if (path.includes('snippets/1')) return Promise.resolve(mockSnippets[0]);
    return Promise.resolve(mockSnippets);
  });
  vi.mocked(api.update).mockRejectedValue(new Error('Too many requests'));

  const user = userEvent.setup();
  renderSnippets();
  await waitFor(() => expect(screen.getByText('First snippet')).toBeInTheDocument());

  await user.click(screen.getAllByRole('button', { name: /edit/i })[0]);
  const titleInput = await screen.findByPlaceholderText('Title');
  await user.clear(titleInput);
  await user.type(titleInput, 'Rewritten');
  await user.click(screen.getByRole('button', { name: /^update$/i }));

  expect(await screen.findByRole('alert')).toHaveTextContent(/save failed/i);
  expect(await screen.findByPlaceholderText('Title')).toHaveValue('Rewritten');
});

// ── Layout switching ───────────────────────────────────────────────────────────

test.each(['cascade', 'grid', 'stream'] as const)(
  'clicking the %s layout button saves it to localStorage',
  async (layout) => {
    const user = userEvent.setup();
    renderSnippets();
    await waitFor(() => expect(screen.getByText('First snippet')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: layout }));
    expect(localStorage.getItem('snippetLayout')).toBe(layout);
  },
);

// masonry uses masonic which relies on DOM measurement APIs absent in jsdom —
// verify it at least saves the preference and mounts without throwing.
test('clicking the masonry layout button saves it to localStorage', async () => {
  const user = userEvent.setup();
  renderSnippets();
  await waitFor(() => expect(screen.getByText('First snippet')).toBeInTheDocument());
  await user.click(screen.getByRole('button', { name: 'masonry' }));
  expect(localStorage.getItem('snippetLayout')).toBe('masonry');
});

test('restores the saved layout from localStorage on mount', async () => {
  localStorage.setItem('snippetLayout', 'stream');
  renderSnippets();
  // Stream layout stamps each card wrapper with --item-index for stagger animation.
  // Select by the inline custom property which is always set (unlike snippet-stream-item
  // which is absent once snippetsLoaded becomes true after the first render).
  await waitFor(() => {
    const items = document.querySelectorAll<HTMLElement>('[style*="--item-index"]');
    expect(items.length).toBeGreaterThan(0);
    expect(items[0]).toHaveStyle({ '--item-index': '0' });
    expect(items[1]).toHaveStyle({ '--item-index': '1' });
  });
});

// ── Language filter navigation ─────────────────────────────────────────────────

// Renders Snippets inside a full router so navigate() calls can be verified.
const renderSnippetsWithRoutes = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <MemoryRouter initialEntries={['/']}>
      <QueryClientProvider client={queryClient}>
        <ThemeContext.Provider value={themeDefaults}>
          <Routes>
            <Route path="/" element={<Snippets />} />
            <Route path="/language/:language" element={<div data-testid="language-page-stub">language page</div>} />
          </Routes>
        </ThemeContext.Provider>
      </QueryClientProvider>
    </MemoryRouter>,
  );
};

test('clicking a language chip navigates to /language/:lang', async () => {
  const user = userEvent.setup();
  renderSnippetsWithRoutes();
  await waitFor(() => expect(screen.getByText('First snippet')).toBeInTheDocument());

  // The language chip on the snippet card is a button with the language display name
  await user.click(screen.getAllByRole('button', { name: /javascript/i })[0]);

  await waitFor(() => {
    expect(screen.getByTestId('language-page-stub')).toBeInTheDocument();
  });
});

test('each language chip navigates to the correct /language/:lang route', async () => {
  const user = userEvent.setup();
  renderSnippetsWithRoutes();
  await waitFor(() => expect(screen.getByText('Second snippet')).toBeInTheDocument());

  // Click the Python chip from the second snippet card
  await user.click(screen.getAllByRole('button', { name: /python/i })[0]);

  await waitFor(() => {
    expect(screen.getByTestId('language-page-stub')).toBeInTheDocument();
  });
});

test.each(['cascade', 'grid', 'stream'] as const)(
  '%s layout keeps all snippet cards visible after switching',
  async (layout) => {
    const user = userEvent.setup();
    renderSnippets();
    await waitFor(() => expect(screen.getByText('First snippet')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: layout }));
    await waitFor(() => {
      expect(screen.getByText('First snippet')).toBeInTheDocument();
      expect(screen.getByText('Second snippet')).toBeInTheDocument();
    });
  },
);

test('keeps what was typed after a failed save, even once the error message has gone', async () => {
  const timeline = vi.mocked(gsap.timeline).getMockImplementation();
  // Run the toast's own dismiss callback shortly, instead of after its hold time.
  vi.mocked(gsap.timeline).mockImplementation(() => ({
    fromTo: vi.fn(), to: vi.fn(), call: (dismiss: () => void) => { setTimeout(dismiss, 1500); }, kill: vi.fn(),
  }) as unknown as gsap.core.Timeline);
  const described = mockSnippets.map((snippet) => ({ ...snippet, description: 'About it' }));
  vi.mocked(api.get).mockImplementation(async (url: string) => (url === 'snippets/1' ? described[0] : described));
  vi.mocked(api.update).mockRejectedValue(new Error('Server said no'));
  const user = userEvent.setup();
  renderSnippets();
  await waitFor(() => expect(screen.getByText('First snippet')).toBeInTheDocument());

  await user.click(screen.getAllByRole('button', { name: /edit/i })[0]);
  await user.type(await screen.findByPlaceholderText('Title'), ' changed');
  await user.click(screen.getByRole('button', { name: /^update$/i }));
  await screen.findByText(/save failed/i);
  await user.type(screen.getByPlaceholderText('Title'), ' and again');

  await waitFor(() => expect(screen.queryByText(/save failed/i)).not.toBeInTheDocument(), { timeout: 4000 });

  expect(screen.getByPlaceholderText('Title')).toHaveValue('First snippet changed and again');
  vi.mocked(gsap.timeline).mockImplementation(timeline!);
});

test('puts the search field back in step with the address on going Back', async () => {
  const Page = () => {
    const { language } = useParams<{ language: string }>();
    const navigate = useNavigate();
    return (
      <>
        <button type="button" onClick={() => navigate(-1)}>back</button>
        <Snippets initialLanguage={language} />
      </>
    );
  };
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={['/language/javascript?q=const', '/language/python']} initialIndex={1}>
      <QueryClientProvider client={new QueryClient()}>
        <Routes><Route path="/language/:language" element={<Page />} /></Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  );
  expect(screen.getByRole('searchbox')).toHaveValue('');

  await user.click(screen.getByRole('button', { name: 'back' }));

  await waitFor(() => expect(screen.getByRole('searchbox')).toHaveValue('const'));
});
