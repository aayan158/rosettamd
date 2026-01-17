-- Update RLS policy to allow doctors to view all patients
-- This allows doctors to select from any patient who has signed up

-- Drop the existing restrictive policy
DROP POLICY IF EXISTS "doctors_view_their_patients" ON public.patients;

-- Create a new policy that allows all doctors to view all patients
-- This is needed so doctors can select patients when creating appointments/notes
CREATE POLICY "doctors_view_all_patients" ON public.patients FOR SELECT 
USING (
  -- Allow if user is a doctor
  EXISTS (
    SELECT 1 FROM public.doctors d WHERE d.id = auth.uid()
  )
);
