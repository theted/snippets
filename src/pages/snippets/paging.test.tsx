import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider, useParams } from 'react-router-dom';
import type { Snippet } from '../../types';
import * as api from '../../utils/api';
import { countFacets, filterSnippets } from '../../utils/searchSnippets';
import { PAGE_SIZE } from '../../utils/snippetPages';
import Snippets from '../Snippets';

vi.mock('../../utils/api', async () => (await import('../../test/mockApi')).createMockApi());

const TAGS = [['hooks', 'react'], ['react'], ['git']];

/** 60 snippets, newest first. Only the oldest one mentions "needle". */
const archive: Snippet[] = Array.from({ length: 60 }, (_, index) => ({
  id: 60 - index,
  title: `Snippet ${60 - index}`,
  content: index === 59 ? 'const a = 1;\nfind(needle);' : 'const a = 1;',
  description: '',
  language: index % 2 ? 'css' : 'javascript',
  tags: TAGS[index % 3],
}));

let failNextPage = false;

/** Answers like the real API: filtered, cut into pages, with the counts beside them. */
const fakeApi = () => {
  vi.mocked(api.getList).mockImplementation(async (path) => {
    const params = new URLSearchParams(path.split('?')[1]);
    const cursor = Number(params.get('cursor') ?? Infinity);
    if (failNextPage && Number.isFinite(cursor)) throw new Error('Server is away');

    const matches = filterSnippets(archive, {
      q: params.get('q') ?? '', language: params.get('language') ?? undefined, tags: params.getAll('tag'),
    });
    const rest = matches.filter(({ id }) => id < cursor);
    const items = rest.slice(0, Number(params.get('limit')));
    return {
      items: items as never[],
      total: matches.length,
      nextCursor: rest.length > items.length ? items[items.length - 1].id : null,
    };
  });
  vi.mocked(api.get).mockImplementation(async (path) => {
    const params = new URLSearchParams(path.split('?')[1]);
    return countFacets(archive, { language: params.get('language') ?? undefined, tags: params.getAll('tag') }) as never;
  });
};

const List = () => <Snippets initialLanguage={useParams<{ language: string }>().language} />;

const open = (address: string) => {
  const router = createMemoryRouter(
    [{ path: '/', element: <List /> }, { path: '/language/:language', element: <List /> }],
    { initialEntries: [address] },
  );
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return () => `${router.state.location.pathname}${router.state.location.search}`;
};

const cards = () => screen.queryAllByTestId('snippet-card');
const asked = () => vi.mocked(api.getList).mock.calls.map(([path]) => path);

beforeEach(() => {
  localStorage.setItem('snippetLayout', 'grid');
  failNextPage = false;
  // Nothing scrolls in here, so pages only come with the button.
  vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} });
  fakeApi();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  localStorage.clear();
});

test('loads the list a page at a time, until the last one', async () => {
  const user = userEvent.setup();
  open('/');

  expect(await screen.findByText(`${PAGE_SIZE} of 60 shown`)).toBeInTheDocument();
  expect(cards()).toHaveLength(PAGE_SIZE);

  await user.click(screen.getByRole('button', { name: 'Show more' }));
  await waitFor(() => expect(cards()).toHaveLength(48));
  await user.click(screen.getByRole('button', { name: 'Show more' }));
  await waitFor(() => expect(cards()).toHaveLength(60));

  expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
  expect(new Set(cards().map((card) => within(card).getByRole('heading').textContent)).size).toBe(60);
});

test('says so when a page does not load, keeps what there is, and tries again', async () => {
  const user = userEvent.setup();
  open('/');
  await screen.findByText(`${PAGE_SIZE} of 60 shown`);

  failNextPage = true;
  await user.click(screen.getByRole('button', { name: 'Show more' }));
  expect(await screen.findByText('The next snippets did not load.')).toBeInTheDocument();
  expect(cards()).toHaveLength(PAGE_SIZE);

  failNextPage = false;
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(cards()).toHaveLength(48));
});

test('search reaches snippets that have not loaded', async () => {
  const user = userEvent.setup();
  const address = open('/');
  await screen.findByText(`${PAGE_SIZE} of 60 shown`);

  await user.type(screen.getByRole('searchbox'), 'needle');
  // Not found among the loaded ones, which is no reason to say there is nothing.
  expect(screen.getByText('Searching…')).toBeInTheDocument();
  expect(screen.queryByText(/nothing matches/i)).not.toBeInTheDocument();

  expect(await screen.findByRole('link', { name: 'Snippet 1' })).toBeInTheDocument();
  expect(screen.getByText('1 of 60 snippets')).toBeInTheDocument();
  expect(address()).toBe('/?q=needle');
  // Typing a word is one question, not one for every letter.
  expect(asked().filter((path) => path.includes('q='))).toHaveLength(1);
});

test('marks the lines that match', async () => {
  open('/?q=needle');
  await screen.findByRole('link', { name: 'Snippet 1' });

  const lines = [...document.querySelectorAll('.code-line')];
  await waitFor(() => expect(lines.map((line) => line.hasAttribute('data-hit'))).toEqual([false, true]));
});

test('tags narrow the list together with language and search, all of it in the address', async () => {
  const user = userEvent.setup();
  const address = open('/');
  const shelf = await screen.findByRole('navigation', { name: 'Tags' });

  await user.click(await within(shelf).findByRole('link', { name: /react\s+40/ }));
  await waitFor(() => expect(address()).toBe('/?tag=react'));
  await screen.findByText('40 of 60 snippets');

  await user.click(await within(shelf).findByRole('link', { name: /hooks\s+20/ }));
  await screen.findByText('20 of 60 snippets');
  expect(address()).toBe('/?tag=react&tag=hooks');

  await user.click(screen.getByRole('link', { name: /^CSS\s+10/ }));
  await screen.findByText('10 of 30 snippets');
  expect(address()).toBe('/language/css?tag=react&tag=hooks');

  await user.type(screen.getByRole('searchbox'), '58');
  await screen.findByText('Nothing matches “58” in CSS tagged #react and #hooks.');

  await user.click(screen.getByRole('button', { name: 'Clear all filters' }));
  await waitFor(() => expect(address()).toBe('/language/css'));
  await screen.findByText('30 snippets');
});

test('a shared address opens filtered, and Backspace takes the last tag away', async () => {
  const user = userEvent.setup();
  const address = open('/?tag=react&tag=Hooks');
  await screen.findByText('20 of 60 snippets');

  await user.click(screen.getByRole('searchbox'));
  await user.keyboard('{Backspace}');
  await screen.findByText('40 of 60 snippets');
  expect(address()).toBe('/?tag=react');

  await user.click(screen.getByRole('link', { name: 'Stop filtering by react' }));
  await screen.findByText('60 snippets');
  expect(address()).toBe('/');
});

test('an archive without tags has no place for them', async () => {
  const tags = archive.map((snippet) => snippet.tags);
  archive.forEach((snippet) => { snippet.tags = []; });
  open('/');
  await screen.findByText(`${PAGE_SIZE} of 60 shown`);
  await act(async () => {});

  expect(screen.queryByRole('navigation', { name: 'Tags' })).not.toBeInTheDocument();
  archive.forEach((snippet, index) => { snippet.tags = tags[index]; });
});

test('typing from far down the list shows the results from the top, from the first letter', async () => {
  const user = userEvent.setup();
  open('/');
  await screen.findByText(`${PAGE_SIZE} of 60 shown`);
  const list = screen.getByRole('region', { name: 'Snippets' });
  vi.spyOn(list, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, -4_000, 800, 9_000));
  const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {});

  await user.type(screen.getByRole('searchbox'), 's');

  await waitFor(() => expect(scrollBy).toHaveBeenCalledWith(expect.objectContaining({ top: -4_000 })));
  scrollBy.mockRestore();
});
