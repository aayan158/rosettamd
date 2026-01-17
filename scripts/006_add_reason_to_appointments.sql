-- Add reason column to appointments table
ALTER TABLE public.appointments 
ADD COLUMN IF NOT EXISTS reason TEXT;
