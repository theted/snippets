import { computeCardWidth } from '../../utils/snippetLayout';

export const AUTO_GUTTER = 20;
const COL_MIN_WIDTH = 260;
const MIN_COLS = 5;
const MAX_COLS = 6;

export const getSnippetColumnSpan = (
  content: string,
  colCount: number,
  colWidth: number,
): 1 | 2 | 3 => {
  const naturalWidth = computeCardWidth(content);
  const span = Math.ceil((naturalWidth + AUTO_GUTTER) / (colWidth + AUTO_GUTTER));

  return Math.max(1, Math.min(span, colCount, 3)) as 1 | 2 | 3;
};

export const packVariableWidth = (
  spans: (1 | 2 | 3)[],
  heights: number[],
  colCount: number,
  colWidth: number,
) => {
  const colHeights = new Array<number>(colCount).fill(0);

  return spans.map((rawSpan, index) => {
    const span = Math.min(rawSpan, colCount) as 1 | 2 | 3;
    let bestCol = 0;
    let bestHeight = Number.POSITIVE_INFINITY;

    for (let col = 0; col <= colCount - span; col += 1) {
      let candidateHeight = colHeights[col];

      for (let spanIndex = 1; spanIndex < span; spanIndex += 1) {
        candidateHeight = Math.max(candidateHeight, colHeights[col + spanIndex]);
      }

      if (candidateHeight < bestHeight) {
        bestHeight = candidateHeight;
        bestCol = col;
      }
    }

    const left = bestCol * (colWidth + AUTO_GUTTER);
    const top = bestHeight;
    const width = span * colWidth + (span - 1) * AUTO_GUTTER;
    const nextHeight = top + heights[index] + AUTO_GUTTER;

    for (let col = bestCol; col < bestCol + span; col += 1) {
      colHeights[col] = nextHeight;
    }

    return { left, top, width };
  });
};

export const getAutoColumnCount = (containerWidth: number) => {
  if (containerWidth <= 0) {
    return MIN_COLS;
  }

  return Math.min(
    MAX_COLS,
    Math.max(MIN_COLS, Math.floor((containerWidth + AUTO_GUTTER) / (COL_MIN_WIDTH + AUTO_GUTTER))),
  );
};

export const getAutoColumnWidth = (containerWidth: number, colCount: number) => {
  if (containerWidth <= 0) {
    return COL_MIN_WIDTH;
  }

  return (containerWidth - (colCount - 1) * AUTO_GUTTER) / colCount;
};
