import type { CSSProperties } from 'react';
import Snippet from '../../components/Snippet';
import type { Snippet as SnippetRecord } from '../../types';
import { useCardActions } from './cardContext';

type Props = {
  snippet: SnippetRecord;
  compact: boolean;
  className?: string;
  style?: CSSProperties;
  wrapperRef?: (element: HTMLDivElement | null) => void;
};

const SnippetCard = ({
  snippet, compact, className, style, wrapperRef,
}: Props) => {
  const { isFavorite, prefetch, ...actions } = useCardActions();

  return (
    <div
      ref={wrapperRef}
      className={className}
      data-glide={snippet.id}
      style={style}
      onMouseEnter={() => prefetch(snippet.id)}
    >
      <Snippet
        id={snippet.id}
        title={snippet.title}
        description={snippet.description}
        content={snippet.content}
        language={snippet.language}
        tags={snippet.tags}
        userId={snippet.userId}
        compact={compact}
        isFavorite={isFavorite(snippet.id)}
        {...actions}
      />
    </div>
  );
};

export default SnippetCard;
