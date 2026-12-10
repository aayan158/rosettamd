-- Add INSERT policy for appointments to allow doctors to create appointments
-- This allows doctors to create appointments for any patient

CREATE POLICY "doctors_insert_appointments" ON public.appointments FOR INSERT 
WITH CHECK (
  -- Allow if the user is a doctor and the doctor_id matches their auth.uid()
  doctor_id = auth.uid() AND
  EXISTS (
    SELECT 1 FROM public.doctors d WHERE d.id = auth.uid()
  )
);
