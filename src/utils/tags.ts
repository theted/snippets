/** One spelling per tag, shared by the form, the address and the API: "#React Hooks" is "react-hooks". */
export const normalizeTag = (value: string): string => value
  .normalize('NFC')
  .toLowerCase()
  .replace(/[\s,]+/g, '-')
  .replace(/^[-#]+/, '')
  .replace(/-+$/, '');

/** Normalized, without blanks and repeats, in the order given. */
export const normalizeTags = (values: string[]): string[] =>
  [...new Set(values.map(normalizeTag))].filter(Boolean);
