import type { CSSProperties } from 'react';

export type SnippetClassSet = {
  container: string;
  heading: string;
  meta: string;
  titleBlock: string;
  titleLink: string;
  kicker: string;
  title: string;
  description: string;
  code: string;
  controls: string;
  controlButton: string;
  cardMaxHeight: string;
  codeFontSize: string;
  codeLineHeight: string;
};

const fullClasses: SnippetClassSet = {
  container: 'glass glass--strong glass--glow group relative overflow-hidden rounded-[2.2rem] p-5 md:p-8 lg:p-10 cursor-pointer flex flex-col',
  heading: 'relative z-10 pb-6 flex-none',
  meta: 'flex flex-col gap-4 md:flex-row md:items-start md:justify-between',
  titleBlock: 'max-w-4xl group/link',
  titleLink: 'block outline-none',
  kicker: 'text-[0.68rem] font-semibold uppercase tracking-[0.30em] text-[var(--color-text-subtle)]',
  title: 'mt-3 font-[var(--font-display)] text-2xl font-[250] tracking-[-0.05em] text-[var(--color-text)] md:text-3xl lg:text-4xl',
  description: 'mt-3 max-w-3xl text-sm leading-7 text-[var(--color-text-muted)]',
  code: 'relative z-10 overflow-hidden rounded-[1.6rem] text-sm flex-1 min-h-0',
  controls: 'relative z-30 mt-5 flex flex-wrap gap-2 opacity-100 transition duration-300 md:translate-y-3 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 flex-none',
  controlButton: 'inline-flex items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-[var(--color-fill)] px-3.5 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.20em] text-[var(--color-text-muted)] transition duration-300 hover:border-[var(--color-line-strong)] hover:bg-[var(--color-fill-hover)] hover:text-[var(--color-text)]',
  cardMaxHeight: '650px',
  codeFontSize: '0.95rem',
  codeLineHeight: '1.7',
};

const compactClasses: SnippetClassSet = {
  container: 'glass glass--glow group relative overflow-hidden rounded-[1.6rem] p-4 md:p-5 cursor-pointer flex flex-col',
  heading: 'relative z-10 pb-3 flex-none',
  meta: 'flex items-start justify-between gap-3',
  titleBlock: 'min-w-0 group/link',
  titleLink: 'block outline-none',
  kicker: 'text-[0.60rem] font-semibold uppercase tracking-[0.28em] text-[var(--color-text-subtle)]',
  title: 'mt-1 font-[var(--font-display)] text-lg font-[300] tracking-[-0.04em] text-[var(--color-text)] md:text-xl',
  description: 'mt-1.5 text-xs leading-5 text-[var(--color-text-muted)] line-clamp-2',
  code: 'relative z-10 overflow-hidden rounded-[1.2rem] text-sm flex-1 min-h-0',
  controls: 'relative z-30 mt-3 flex flex-wrap gap-2 opacity-100 transition duration-300 md:translate-y-3 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 flex-none',
  controlButton: 'inline-flex items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-[var(--color-fill)] px-3 py-1.5 text-[0.60rem] font-semibold uppercase tracking-[0.18em] text-[var(--color-text-muted)] transition duration-300 hover:border-[var(--color-line-strong)] hover:bg-[var(--color-fill-hover)] hover:text-[var(--color-text)]',
  cardMaxHeight: '500px',
  codeFontSize: '0.82rem',
  codeLineHeight: '1.6',
};

const baseCodeStyle: CSSProperties = {
  margin: 0,
  padding: '0.5rem 0',
  background: 'transparent',
  border: 'none',
  boxShadow: 'none',
  letterSpacing: '0.012em',
  WebkitFontSmoothing: 'antialiased',
  MozOsxFontSmoothing: 'grayscale',
  textRendering: 'geometricPrecision',
};

type SnippetContainerStyleParams = {
  compact: boolean;
  forceAutoSize: boolean;
};

export const getSnippetClasses = (compact: boolean) =>
  compact ? compactClasses : fullClasses;

export const getSnippetCodeStyle = (classes: SnippetClassSet, compact: boolean): CSSProperties => ({
  ...baseCodeStyle,
  borderRadius: compact ? '1.2rem' : '1.8rem',
  fontSize: classes.codeFontSize,
  lineHeight: classes.codeLineHeight,
});

export const getSnippetContainerStyle = ({
  compact,
  forceAutoSize,
}: SnippetContainerStyleParams): CSSProperties => ({
  maxHeight: forceAutoSize ? undefined : getSnippetClasses(compact).cardMaxHeight,
});

export const getSnippetScrollFadeStyle = (showScrollFade: boolean): CSSProperties => ({
  background: 'linear-gradient(to bottom, transparent 55%, oklch(0.11 0.016 255 / 0.38))',
  opacity: showScrollFade ? 1 : 0,
  borderRadius: 'inherit',
});

export const getSnippetFavoriteButtonClassName = (
  controlButtonClassName: string,
  isFavorite: boolean,
) =>
  [
    controlButtonClassName,
    isFavorite ? '!border-[oklch(0.78_0.16_88_/_0.45)] !text-[oklch(0.82_0.18_88)]' : '',
  ]
    .filter(Boolean)
    .join(' ');
