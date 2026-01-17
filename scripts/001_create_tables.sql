-- Create doctors table
CREATE TABLE IF NOT EXISTS public.doctors (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  medical_license_number TEXT NOT NULL,
  hospital_affiliation TEXT,
  specialty TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create patients table
CREATE TABLE IF NOT EXISTS public.patients (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone_number TEXT,
  rfid_wristband_id TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create appointments table
CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  appointment_date TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'recording_complete', 'ready_for_review', 'approved')),
  audio_recording_url TEXT,
  audio_duration_seconds INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create clinical_notes table
CREATE TABLE IF NOT EXISTS public.clinical_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE UNIQUE,
  soap_subjective TEXT,
  soap_objective TEXT,
  soap_assessment TEXT,
  soap_plan TEXT,
  patient_summary TEXT,
  draft_notes TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'ready_for_review', 'approved')),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create patient_questions table for Q&A feature
CREATE TABLE IF NOT EXISTS public.patient_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security on all tables
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_questions ENABLE ROW LEVEL SECURITY;

-- Doctors policies
CREATE POLICY "doctors_select_own" ON public.doctors FOR SELECT USING (auth.uid() = id);
CREATE POLICY "doctors_insert_own" ON public.doctors FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "doctors_update_own" ON public.doctors FOR UPDATE USING (auth.uid() = id);

-- Patients policies
CREATE POLICY "patients_select_own" ON public.patients FOR SELECT USING (auth.uid() = id);
CREATE POLICY "patients_insert_own" ON public.patients FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "patients_update_own" ON public.patients FOR UPDATE USING (auth.uid() = id);

-- Doctors can view patients they have appointments with
CREATE POLICY "doctors_view_their_patients" ON public.patients FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.appointments a 
    JOIN public.doctors d ON d.id = a.doctor_id 
    WHERE a.patient_id = patients.id AND d.id = auth.uid()
  )
);

-- Appointments policies
CREATE POLICY "doctors_view_appointments" ON public.appointments FOR SELECT 
USING (doctor_id = auth.uid());

CREATE POLICY "doctors_update_appointments" ON public.appointments FOR UPDATE 
USING (doctor_id = auth.uid());

CREATE POLICY "patients_view_approved_appointments" ON public.appointments FOR SELECT 
USING (patient_id = auth.uid() AND status = 'approved');

-- Clinical notes policies
CREATE POLICY "doctors_manage_notes" ON public.clinical_notes FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.appointments a WHERE a.id = clinical_notes.appointment_id AND a.doctor_id = auth.uid()
  )
);

CREATE POLICY "patients_view_approved_notes" ON public.clinical_notes FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.appointments a 
    WHERE a.id = clinical_notes.appointment_id 
    AND a.patient_id = auth.uid() 
    AND clinical_notes.status = 'approved'
  )
);

-- Patient questions policies
CREATE POLICY "patients_manage_own_questions" ON public.patient_questions FOR ALL 
USING (patient_id = auth.uid());

CREATE POLICY "doctors_view_questions" ON public.patient_questions FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.appointments a WHERE a.id = patient_questions.appointment_id AND a.doctor_id = auth.uid()
  )
);
