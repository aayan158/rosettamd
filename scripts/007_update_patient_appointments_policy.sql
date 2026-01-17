-- Update RLS policy to allow patients to view their own appointments
-- Currently only allows 'approved' status, but patients should see all their appointments

-- Drop the existing restrictive policy
DROP POLICY IF EXISTS "patients_view_approved_appointments" ON public.appointments;

-- Create a new policy that allows patients to view all their own appointments
CREATE POLICY "patients_view_own_appointments" ON public.appointments FOR SELECT 
USING (patient_id = auth.uid());
