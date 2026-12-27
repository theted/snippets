import type { CSSProperties } from 'react';
import type { SyntaxHighlighterProps } from 'react-syntax-highlighter';
import SyntaxHighlighter from 'react-syntax-highlighter/dist/esm/light';
import createElement from 'react-syntax-highlighter/dist/esm/create-element';
import * as syntaxStyles from 'react-syntax-highlighter/dist/esm/styles/hljs';
import { HIGHLIGHT_LANGUAGES } from './highlightLanguages';
import CodeLines from './CodeLines';
import { getSyntaxPalette, type SyntaxTheme } from './syntaxPalette';

Object.entries(HIGHLIGHT_LANGUAGES).forEach(([name, grammar]) => {
  SyntaxHighlighter.registerLanguage(name, grammar);
});

const allStyles = syntaxStyles as Record<string, SyntaxTheme>;

type Props = {
  code: string;
  language: string;
  theme: string;
  className: string;
  style: CSSProperties;
};

type RendererProps = Parameters<NonNullable<SyntaxHighlighterProps['renderer']>>[0];

const renderer = ({ rows, stylesheet, useInlineStyles }: RendererProps) => (
  <CodeLines
    lines={rows.map((node: RendererProps['rows'][number], index: number) => createElement({
      node, stylesheet, useInlineStyles, key: index,
    }))}
  />
);

const HighlightedCode = ({
  code, language, theme, className, style,
}: Props) => {
  const syntaxTheme = allStyles[theme] ?? allStyles.vs2015;

  return (
    <SyntaxHighlighter
      language={Object.hasOwn(HIGHLIGHT_LANGUAGES, language) ? language : 'plaintext'}
      style={syntaxTheme}
      useInlineStyles
      wrapLines
      renderer={renderer}
      PreTag="div"
      className={className}
      customStyle={{ ...style, ...getSyntaxPalette(theme, syntaxTheme) }}
    >
      {code}
    </SyntaxHighlighter>
  );
};

export default HighlightedCode;
