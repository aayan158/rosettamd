-- Remove the index on transcript column
-- The transcript text is too large for a standard B-tree index
-- If full-text search is needed later, we can use a GIN index with tsvector

DROP INDEX IF EXISTS idx_clinical_notes_transcript;
