-- Add transcript column to clinical_notes table
-- This stores the Deepgram transcription of the audio recording

ALTER TABLE public.clinical_notes 
ADD COLUMN IF NOT EXISTS transcript TEXT;

-- Note: We don't create an index on transcript because the text can be very large
-- and exceeds PostgreSQL's B-tree index size limit. If full-text search is needed,
-- use a GIN index with tsvector instead.
