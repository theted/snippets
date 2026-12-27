-- CI re-runs every migration, so seed only an empty table: a deleted seed stays deleted.
INSERT INTO snippets (id, title, content, language)
SELECT
  1,
  'Functional programming goodies',
  $$const filter = (list, predicate) => list.filter (predicate)

const filterLessThan = (list, value) => filter (list, (elem) => elem < value)

const filterGreaterOrEqual = (list, value) => filter (list, (elem) => elem >= value)

const quicksort = ([head, ...tail]) =>  {
  if (head === undefined) return []

  let elemsLess = filterLessThan (tail, head),
      elemsGreater = filterGreaterOrEqual (tail, head)

  return [...quicksort (elemsLess), head, ...quicksort (elemsGreater)]
}$$,
  'javascript'
WHERE NOT EXISTS (SELECT 1 FROM snippets);

-- The seed names its id, which leaves the sequence behind and made the first
-- insert collide. Only ever move the sequence forward, so ids are never reused.
SELECT setval('snippets_id_seq', latest.id)
FROM (SELECT MAX(id) AS id FROM snippets) AS latest, snippets_id_seq AS seq
WHERE latest.id IS NOT NULL AND (NOT seq.is_called OR seq.last_value < latest.id);
