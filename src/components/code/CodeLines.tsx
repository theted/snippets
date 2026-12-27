import type { CSSProperties, ReactNode } from 'react';

type Props = {
  lines: ReactNode[];
};

/** One block per line: the gutter numbers come from a CSS counter, so they are never copied. */
const CodeLines = ({ lines }: Props) => (
  <>
    {lines.map((line, index) => (
      // Lines of one immutable string never reorder.
      // eslint-disable-next-line react/no-array-index-key
      <span className="code-line" key={index}>
        <span className="code-line__text">{line}</span>
      </span>
    ))}
  </>
);

export const gutterStyle = (lineCount: number) =>
  ({ '--gutter-digits': String(lineCount).length }) as CSSProperties;

export default CodeLines;
