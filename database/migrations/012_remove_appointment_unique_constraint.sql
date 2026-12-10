-- Remove UNIQUE constraint on appointment_id to allow multiple notes per appointment
-- This allows each transcription to create a new clinical note

-- Drop the unique constraint
ALTER TABLE public.clinical_notes 
DROP CONSTRAINT IF EXISTS clinical_notes_appointment_id_key;

-- Add an index for performance (but not unique)
CREATE INDEX IF NOT EXISTS idx_clinical_notes_appointment_id ON public.clinical_notes(appointment_id);
