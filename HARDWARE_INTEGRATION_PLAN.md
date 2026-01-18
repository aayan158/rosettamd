# Hardware Integration Plan: ESP32 → Next.js → AI Notes

## Overview
Connect ESP32 hardware to Next.js app for automatic clinical note generation from audio recordings.

## Step-by-Step Implementation

### Phase 1: RFID to Patient Linking ✅ (Database Ready)
**Status**: Database already has `rfid_wristband_id` column in `patients` table

**Steps:**
1. ✅ Database schema already supports RFID (`rfid_wristband_id TEXT UNIQUE` in patients table)
2. Create admin/doctor UI to link RFID cards to patients
3. Create API endpoint to lookup patient by RFID

### Phase 2: Session Management API
**Create API endpoints for ESP32 communication:**

1. **POST `/api/session`** - Handle START/STOP events
   - Receives: `{ event: "START" | "STOP", session: string, patient: string (RFID) }`
   - Creates/updates session record
   - Returns session info

2. **POST `/api/upload`** - Receive audio files
   - Receives: WAV file + headers (`X-Session-ID`, `X-Patient-ID`)
   - Saves file to storage (Supabase Storage or local)
   - Updates appointment with `audio_recording_url`
   - Returns success/error

### Phase 3: Audio Storage
**Decide on storage solution:**
- Option A: Supabase Storage (recommended for production)
- Option B: Local filesystem (for development)
- Store files as: `recordings/{session_id}.wav`

### Phase 4: Deepgram Integration (Later)
**Transcribe audio to text:**
1. Install Deepgram SDK
2. Create API endpoint `/api/transcribe`
3. After upload, automatically transcribe audio
4. Store transcript in database (new column or separate table)

### Phase 5: AI Note Generation
**Auto-generate clinical notes:**
1. After transcription completes, trigger AI note generation
2. Use existing `/api/doctor/generate-note` endpoint
3. Pass transcript as `doctorInput`
4. Auto-create appointment if needed
5. Save generated note to `clinical_notes` table

### Phase 6: Doctor Review & Approval
**Workflow:**
1. Doctor sees new recordings in dashboard
2. Can review transcript
3. Can review/edit AI-generated notes
4. Approve notes to make visible to patient

## Database Changes Needed

### New Table: `recording_sessions`
```sql
CREATE TABLE IF NOT EXISTS public.recording_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT UNIQUE NOT NULL,
  patient_id UUID REFERENCES public.patients(id),
  rfid_uid TEXT NOT NULL,
  appointment_id UUID REFERENCES public.appointments(id),
  status TEXT NOT NULL DEFAULT 'recording' CHECK (status IN ('recording', 'uploading', 'transcribing', 'completed', 'failed')),
  audio_file_url TEXT,
  transcript TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Update `appointments` table (already has these):
- ✅ `audio_recording_url TEXT`
- ✅ `audio_duration_seconds INTEGER`

## API Endpoints to Create

### 1. `/api/session` (POST)
**Purpose**: Handle START/STOP events from ESP32

**Request Body:**
```json
{
  "event": "START" | "STOP",
  "session": "1234567890",
  "patient": "A1B2C3D4" // RFID UID
}
```

**Response:**
```json
{
  "success": true,
  "session_id": "uuid",
  "patient_id": "uuid",
  "appointment_id": "uuid" | null
}
```

### 2. `/api/upload` (POST)
**Purpose**: Receive audio file from ESP32

**Headers:**
- `Content-Type: audio/wav`
- `X-Session-ID: string`
- `X-Patient-ID: string` (RFID UID)

**Response:**
```json
{
  "success": true,
  "file_url": "https://...",
  "session_id": "uuid"
}
```

### 3. `/api/rfid/lookup` (GET)
**Purpose**: Find patient by RFID UID (for ESP32 or admin UI)

**Query Params:**
- `rfid`: RFID UID string

**Response:**
```json
{
  "patient": {
    "id": "uuid",
    "full_name": "John Doe",
    "email": "john@example.com"
  } | null
}
```

## Implementation Order

1. ✅ **RFID Lookup API** - Quick win, needed for everything else
2. ✅ **Session Management API** - Track recording sessions
3. ✅ **Audio Upload API** - Receive files from ESP32
4. ⏳ **Storage Setup** - Configure Supabase Storage or local storage
5. ⏳ **Deepgram Integration** - Transcribe audio (later)
6. ⏳ **Auto Note Generation** - Trigger AI after transcription
7. ⏳ **Doctor Dashboard** - Show pending recordings/notes

## ESP32 Code Changes Needed

### Update `BACKEND_URL` and `UPLOAD_URL`:
```cpp
// Change from hardcoded IP to your actual backend
const char* BACKEND_URL = "http://YOUR_IP:3000/api/session";
const char* UPLOAD_URL = "http://YOUR_IP:3000/api/upload";
```

### Add RFID lookup before recording:
```cpp
// Before START event, verify patient exists
String patientInfo = lookupPatientByRFID(patientID);
if (patientInfo == "") {
  // Show error on display
  return;
}
```

## Next Steps (Priority Order)

1. **Create RFID lookup API** (`/api/rfid/lookup`)
2. **Create session management API** (`/api/session`)
3. **Create upload API** (`/api/upload`)
4. **Create admin UI** to link RFID cards to patients
5. **Test ESP32 → Next.js communication**
6. **Set up storage** (Supabase Storage recommended)
7. **Add Deepgram** (when ready)
8. **Auto-generate notes** after transcription
