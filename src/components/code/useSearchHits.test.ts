import { findRanges } from './useSearchHits';

const line = (html: string) => {
  const element = document.createElement('span');
  element.innerHTML = html;
  document.body.append(element);
  return element;
};

const found = (html: string, words: string[]) => findRanges(line(html), words).map(String);

test('finds every match, whatever the case', () => {
  expect(found('Timer = setTimer(timer)', ['timer'])).toEqual(['Timer', 'Timer', 'timer']);
});

test('finds a match that syntax colours have cut up', () => {
  expect(found('<i>set</i><b>Time</b>out(<i>run</i>)', ['settimeout'])).toEqual(['setTimeout']);
});

test('takes the longest word where two overlap, and reads symbols as they are', () => {
  expect(found('timeout time', ['time', 'timeout'])).toEqual(['timeout', 'time']);
  expect(found('a.b(c) [x] a+b', ['a.b(', '[x]', 'a+b'])).toEqual(['a.b(', '[x]', 'a+b']);
  expect(found('nothing here', ['.*'])).toEqual([]);
});
