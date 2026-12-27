import { act, render, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import useScrollMemory from './useScrollMemory';
import { getLastList, rememberList, historyEntry } from '../utils/scrollMemory';

const Page = () => {
  useScrollMemory();
  return null;
};

/** The page is as tall as the test says, like a list that is still loading. */
let height = 5_000;
let top = 0;

beforeEach(() => {
  height = 5_000;
  top = 0;
  sessionStorage.clear();
  vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => top);
  vi.spyOn(window, 'scrollTo').mockImplementation(((x: number | ScrollToOptions, y?: number) => {
    top = Math.min(typeof x === 'number' ? y ?? 0 : x.top ?? 0, height);
  }) as typeof window.scrollTo);
});

afterEach(() => vi.restoreAllMocks());

const open = () => {
  const router = createMemoryRouter([{ path: '*', element: <Page /> }], { initialEntries: ['/'] });
  render(<RouterProvider router={router} />);
  return router;
};

const scroll = (to: number) => act(() => {
  top = to;
  window.dispatchEvent(new Event('scroll'));
});

test('a new page starts at the top, and Back returns to where you were', async () => {
  const router = open();
  scroll(2_400);

  await act(() => router.navigate('/snippets/7'));
  expect(top).toBe(0);

  await act(() => router.navigate(-1));
  expect(top).toBe(2_400);
});

test('waits for the list to grow back before it scrolls', async () => {
  const router = open();
  scroll(2_400);
  await act(() => router.navigate('/snippets/7'));

  height = 300;
  await act(() => router.navigate(-1));
  expect(top).toBe(300);

  height = 5_000;
  await waitFor(() => expect(top).toBe(2_400));
});

test('gives up as soon as you scroll yourself', async () => {
  const router = open();
  scroll(2_400);
  await act(() => router.navigate('/snippets/7'));
  height = 300;
  await act(() => router.navigate(-1));

  window.dispatchEvent(new Event('wheel'));
  height = 5_000;
  await new Promise((resolve) => { setTimeout(resolve, 60); });
  expect(top).toBe(300);
});

test('a changed filter on the same page does not move it', async () => {
  const router = open();
  scroll(800);
  await act(() => router.navigate('/?tag=react'));
  expect(top).toBe(800);
});

test('the way back to the list goes to its filter and position', async () => {
  const router = open();
  await act(() => router.navigate('/?tag=react'));
  scroll(1_100);
  const { location } = router.state;
  rememberList({ path: `${location.pathname}${location.search}`, entry: historyEntry(location) });
  await act(() => router.navigate('/snippets/7'));

  const { path, state } = getLastList();
  await act(() => router.navigate(path, { state }));

  expect(router.state.location.search).toBe('?tag=react');
  expect(top).toBe(1_100);
});

test('the way back is the whole archive when no list was open', () => {
  expect(getLastList().path).toBe('/');
});
