-- Tags, one row per snippet and tag. A new table only: no existing table, column
-- or row changes, so an API from before tags keeps working on the same database.
-- Deleting a snippet takes its tags along.
CREATE TABLE IF NOT EXISTS snippet_tags (
  snippet_id BIGINT NOT NULL REFERENCES snippets(id) ON DELETE CASCADE,
  tag TEXT NOT NULL,
  PRIMARY KEY (snippet_id, tag)
);

CREATE INDEX IF NOT EXISTS snippet_tags_tag_idx ON snippet_tags (tag);
