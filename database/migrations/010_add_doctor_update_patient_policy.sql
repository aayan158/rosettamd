-- Allow doctors to update patients (for RFID linking)
-- This is needed so doctors can link RFID cards to patients

CREATE POLICY "doctors_update_patients" ON public.patients FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM public.doctors d WHERE d.id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.doctors d WHERE d.id = auth.uid()
  )
);
