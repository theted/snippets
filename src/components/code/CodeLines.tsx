import { useRef, type CSSProperties, type ReactNode } from 'react';
import useSearchHits from './useSearchHits';

type Props = {
  lines: ReactNode[];
};

/** One block per line: the gutter numbers come from a CSS counter, so they are never copied. */
const CodeLines = ({ lines }: Props) => {
  const firstLine = useRef<HTMLSpanElement>(null);

  useSearchHits(() => firstLine.current?.parentElement?.children);

  return (
    <>
      {lines.map((line, index) => (
        // Lines of one immutable string never reorder.
        // eslint-disable-next-line react/no-array-index-key
        <span className="code-line" key={index} ref={index === 0 ? firstLine : undefined}>
          <span className="code-line__text">{line}</span>
        </span>
      ))}
    </>
  );
};

export const gutterStyle = (lineCount: number) =>
  ({ '--gutter-digits': String(lineCount).length }) as CSSProperties;

export default CodeLines;
