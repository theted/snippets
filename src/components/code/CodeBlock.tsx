import {
  lazy, Suspense, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode,
} from 'react';
import { ThemeContext } from '../../contexts/themeContext';
import { formatCountLabel } from '../../utils/formatters';
import Icon from '../Icon';
import { gutterStyle } from './CodeLines';
import PlainCode from './PlainCode';
import useCopy from './useCopy';

// The highlighter and its hundred themes load after the page is readable.
const HighlightedCode = lazy(() => import('./HighlightedCode'));

const COPY_LABELS = { idle: 'Copy', copied: 'Copied', failed: 'Copy failed' };
const COPY_ANNOUNCEMENTS = { idle: '', copied: 'Copied to clipboard', failed: 'Could not copy to clipboard' };

type Props = {
  content: string;
  language: string;
  theme: string;
  highlighted: boolean;
  /** The language badge, shown at the start of the block's header. */
  label: ReactNode;
};

const CodeBlock = ({
  content, language, theme, highlighted, label,
}: Props) => {
  const { showLineNumbers, wrapLines, setWrapLines } = useContext(ThemeContext);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showScrollFade, setShowScrollFade] = useState(false);
  const { state, copy } = useCopy();
  const lineCount = content.split('\n').length;

  const measure = () => {
    const el = scrollRef.current;
    if (el) setShowScrollFade(el.scrollHeight - el.scrollTop > el.clientHeight + 4);
  };

  useEffect(measure, [content, highlighted, wrapLines]);

  const className = [
    'code-block',
    showLineNumbers ? 'code-block--numbered' : '',
    wrapLines ? 'code-block--wrap' : '',
  ].filter(Boolean).join(' ');
  const style: CSSProperties = gutterStyle(lineCount);
  const plain = <PlainCode code={content} className={className} style={style} />;

  return (
    <div className="code-frame">
      <div className="code-bar">
        {label}
        <span className="code-bar__count">{formatCountLabel(lineCount, 'line')}</span>
        <button
          type="button"
          className="code-button"
          aria-pressed={wrapLines}
          onClick={() => setWrapLines(!wrapLines)}
          title="Wrap long lines"
        >
          Wrap
        </button>
        <button
          type="button"
          className="code-button code-button--copy"
          data-action="copy"
          data-state={state}
          onClick={() => { void copy(content); }}
        >
          <Icon name={state === 'copied' ? 'check' : 'code'} />
          {COPY_LABELS[state]}
        </button>
        <span className="sr-only" role="status">{COPY_ANNOUNCEMENTS[state]}</span>
      </div>
      <div className="code-viewport">
        <div
          data-testid="code-scroll-wrap"
          ref={scrollRef}
          onScroll={measure}
          className="code-scroll"
        >
          {highlighted ? (
            <Suspense fallback={plain}>
              <HighlightedCode
                code={content}
                language={language}
                theme={theme}
                className={className}
                style={style}
              />
            </Suspense>
          ) : plain}
        </div>
        <div
          data-testid="scroll-fade"
          aria-hidden="true"
          className="code-fade"
          style={{ opacity: showScrollFade ? 1 : 0 }}
        />
      </div>
    </div>
  );
};

export default CodeBlock;
