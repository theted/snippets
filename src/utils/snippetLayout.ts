/** Room for the language, Wrap and Copy above the code, and Save, Edit and Delete below it. */
const MIN_WIDTH = 340;
const MAX_WIDTH = 1400;

/**
 * Estimates the ideal card width for a snippet in auto-size layout.
 *
 * Approximates the longest line rendered at 1.18rem monospace (~10.5px/char)
 * plus padding/gutter overhead, clamped to a sensible min/max range.
 */
export const computeCardWidth = (content: string): number => {
  const longestLine = content.split('\n').reduce((max, line) => Math.max(max, line.length), 0);
  return Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, longestLine * 9 + 100));
};
