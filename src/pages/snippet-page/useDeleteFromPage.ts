import type { RefObject } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { remove } from '../../utils/api';
import { play } from '../../utils/motion';
import { getLastList } from '../../utils/scrollMemory';
import { forgetSnippet } from '../../utils/snippetQueryCache';
import type { SnippetId } from '../../types';
import { setHomeRestoreFlag } from './snippetPageUtils';

/** Deleting from the snippet's own page: it fades out, and the list it came from returns. */
const useDeleteFromPage = (
  snippetId: SnippetId | null,
  contentRef: RefObject<HTMLDivElement | null>,
  navigate: NavigateFunction,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (snippetId === null) throw new Error('Snippet id is required');

      await play(contentRef.current, [{ opacity: 0, transform: 'translateY(-1rem)' }], { duration: 180, easing: 'ease-in', fill: 'forwards' });
      await remove('snippets', snippetId);
    },
    onError: () => contentRef.current?.getAnimations?.().forEach((animation) => animation.cancel()),
    onSuccess: async () => {
      await forgetSnippet(queryClient, snippetId!);
      setHomeRestoreFlag();
      const { path, state } = getLastList();
      navigate(path, { state });
    },
  });
};

export default useDeleteFromPage;
