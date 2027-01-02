import { act, renderHook } from '@testing-library/react';
import useSnippetPageNavigation from './useSnippetPageNavigation';

afterEach(() => vi.unstubAllGlobals());

test('a refused clipboard leaves the link marked as not copied', async () => {
  const writeText = vi.fn().mockRejectedValue(new Error('Write permission denied.'));
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  const { result } = renderHook(() => useSnippetPageNavigation({
    isEditing: false,
    prevId: null,
    nextId: null,
    navigate: vi.fn(),
    startTransition: (callback) => callback(),
  }));

  await act(() => expect(result.current.copyLink()).resolves.toBeUndefined());

  expect(writeText).toHaveBeenCalledWith(window.location.href);
  expect(result.current.linkCopied).toBe(false);
});
