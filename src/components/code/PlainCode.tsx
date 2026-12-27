import type { CSSProperties } from 'react';
import CodeLines from './CodeLines';

type Props = {
  code: string;
  className: string;
  style: CSSProperties;
};

/** Same layout as the highlighted block, so nothing moves when the colours arrive. */
const PlainCode = ({ code, className, style }: Props) => (
  <pre className={className} style={{ ...style, background: 'var(--code-ground)', color: 'var(--code-ink)' }}>
    <code><CodeLines lines={code.split('\n')} /></code>
  </pre>
);

export default PlainCode;
