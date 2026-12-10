-- Saved job descriptions: a title, optional company and source URL, and the posting text.
-- The table was created in 001 but never written by the app, so tightening it is safe.

ALTER TABLE job_descriptions
  ADD COLUMN title      TEXT,
  ADD COLUMN company    TEXT,
  ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

UPDATE job_descriptions SET title = 'Untitled' WHERE title IS NULL;
UPDATE job_descriptions SET raw_text = '' WHERE raw_text IS NULL;

ALTER TABLE job_descriptions
  ALTER COLUMN title SET NOT NULL,
  ALTER COLUMN raw_text SET NOT NULL;

CREATE INDEX job_descriptions_created_at_idx ON job_descriptions (created_at DESC);
