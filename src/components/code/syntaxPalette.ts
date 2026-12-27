import type { CSSProperties } from 'react';

export type SyntaxTheme = Record<string, CSSProperties>;

/**
 * The colours a highlight theme needs behind it. Without its own background a light
 * theme is dark text on a dark card. The default theme takes the app's ink instead
 * of its flat grey.
 */
export const getSyntaxPalette = (name: string, theme: SyntaxTheme): CSSProperties => {
  if (name === 'vs2015' || !theme.hljs) {
    return { background: 'var(--code-ground)', color: 'var(--code-ink)' };
  }

  const { background, backgroundColor, color } = theme.hljs;

  const ground = (background ?? backgroundColor ?? 'var(--code-ground)') as string;

  // The line-number gutter is sticky, so it has to paint the same ground itself.
  return {
    background: ground,
    color: color ?? 'var(--code-ink)',
    '--gutter-ground': ground,
  } as CSSProperties;
};
