-- Restore RLS policy to only allow patients to view approved clinical notes
-- This ensures notes must be reviewed and approved by doctors before patients can see them

-- Drop the existing policy that allows all notes
DROP POLICY IF EXISTS "patients_view_own_notes" ON public.clinical_notes;

-- Create a policy that only allows patients to view approved notes
CREATE POLICY "patients_view_approved_notes" ON public.clinical_notes FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.appointments a 
    WHERE a.id = clinical_notes.appointment_id 
    AND a.patient_id = auth.uid()
    AND clinical_notes.status = 'approved'
  )
);
