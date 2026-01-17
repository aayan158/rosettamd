-- Update RLS policy to allow patients to view their own clinical notes
-- Currently only allows 'approved' status, but patients should see all their notes

-- Drop the existing restrictive policy
DROP POLICY IF EXISTS "patients_view_approved_notes" ON public.clinical_notes;

-- Create a new policy that allows patients to view all their own clinical notes
-- Notes are linked to appointments, so we check through appointments
CREATE POLICY "patients_view_own_notes" ON public.clinical_notes FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.appointments a 
    WHERE a.id = clinical_notes.appointment_id 
    AND a.patient_id = auth.uid()
  )
);
