import { normalizeTag, normalizeTags } from './tags';

test.each([
  ['React', 'react'],
  ['  #React Hooks ', 'react-hooks'],
  ['c++', 'c++'],
  ['Årsbok', 'årsbok'],
  ['Å', 'å'],
  ['a, b', 'a-b'],
  [' # ', ''],
])('%j is the tag %j', (value, tag) => {
  expect(normalizeTag(value)).toBe(tag);
  expect(normalizeTag(tag)).toBe(tag);
});

test('drops blanks and repeats, and keeps the order', () => {
  expect(normalizeTags(['sql', '', 'React', 'SQL', 'react '])).toEqual(['sql', 'react']);
});
