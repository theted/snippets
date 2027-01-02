import { memo } from 'react';
import Glide from '../../components/Glide';
import { SearchWordsContext } from '../../components/code/useSearchHits';
import type { SnippetLayout } from '../../config';
import type { Snippet as SnippetRecord } from '../../types';
import type { CardActions } from './cardContext';
import SnippetLayouts from './SnippetLayouts';

type Props = {
  snippets: SnippetRecord[];
  layout: SnippetLayout;
  /** The searched words to light up in the cards. */
  words: string[];
  actions: CardActions;
};

/**
 * The cards. Memoized, as there can be hundreds: a keystroke in the search field paints
 * before any of them is drawn again.
 */
const ResultCards = memo(({
  snippets, layout, words, actions,
}: Props) => (
  <SearchWordsContext.Provider value={words}>
    <Glide watch={`${layout}:${snippets.map(({ id }) => id).join()}`}>
      <SnippetLayouts snippets={snippets} layout={layout} actions={actions} />
    </Glide>
  </SearchWordsContext.Provider>
));

export default ResultCards;
