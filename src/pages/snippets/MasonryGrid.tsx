import { memo, useState } from 'react';
import { Masonry } from 'masonic';
import type { Snippet as SnippetRecord } from '../../types';
import SnippetCard from './SnippetCard';

const MasonryCard = memo(({ data }: { data: SnippetRecord }) => <SnippetCard snippet={data} compact />);

const isContinued = (before: SnippetRecord[], after: SnippetRecord[]) =>
  before.length <= after.length && before.every(({ id }, index) => id === after[index].id);

/**
 * masonic can add to the end of its list, but not shrink or reorder it. The number
 * goes up when the list is another one, and stays when only a page was added.
 */
const useListVersion = (snippets: SnippetRecord[]) => {
  const [list, setList] = useState({ snippets, version: 0 });
  if (list.snippets === snippets) return list.version;

  const version = isContinued(list.snippets, snippets) ? list.version : list.version + 1;
  setList({ snippets, version });
  return version;
};

const MasonryGrid = ({ snippets }: { snippets: SnippetRecord[] }) => {
  const version = useListVersion(snippets);

  return (
    <div className="mt-12 md:mt-16">
      <Masonry
        key={version}
        items={snippets}
        render={MasonryCard}
        columnGutter={32}
        columnWidth={380}
        overscanBy={2}
        itemKey={(snippet) => snippet.id}
      />
    </div>
  );
};

export default MasonryGrid;
