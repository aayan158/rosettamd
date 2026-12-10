-- Create recording_sessions table to track ESP32 recording sessions
CREATE TABLE IF NOT EXISTS public.recording_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT UNIQUE NOT NULL,
  patient_id UUID REFERENCES public.patients(id) ON DELETE SET NULL,
  rfid_uid TEXT NOT NULL,
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'recording' CHECK (status IN ('recording', 'uploading', 'transcribing', 'completed', 'failed')),
  audio_file_url TEXT,
  transcript TEXT,
  audio_duration_seconds INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.recording_sessions ENABLE ROW LEVEL SECURITY;

-- Allow ESP32 to create/update sessions (no auth required for hardware)
CREATE POLICY "allow_session_operations" ON public.recording_sessions 
  FOR ALL 
  USING (true)
  WITH CHECK (true);

-- Allow doctors to view all sessions
CREATE POLICY "doctors_view_sessions" ON public.recording_sessions 
  FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM public.doctors d WHERE d.id = auth.uid()
    )
  );

-- Allow patients to view their own sessions
CREATE POLICY "patients_view_own_sessions" ON public.recording_sessions 
  FOR SELECT 
  USING (patient_id = auth.uid());

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_recording_sessions_session_id ON public.recording_sessions(session_id);
CREATE INDEX IF NOT EXISTS idx_recording_sessions_rfid_uid ON public.recording_sessions(rfid_uid);
CREATE INDEX IF NOT EXISTS idx_recording_sessions_patient_id ON public.recording_sessions(patient_id);
CREATE INDEX IF NOT EXISTS idx_recording_sessions_status ON public.recording_sessions(status);
