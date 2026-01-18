# Phase 2: Session Management API - Implementation Complete ✅

## What Was Implemented

### 1. Database Table: `recording_sessions`
**File:** `scripts/009_create_recording_sessions.sql`

Tracks ESP32 recording sessions with:
- `session_id` (TEXT) - Unique session ID from ESP32
- `patient_id` (UUID) - Linked patient
- `rfid_uid` (TEXT) - RFID card UID
- `appointment_id` (UUID) - Associated appointment (optional)
- `status` - Tracks progress: `recording` → `uploading` → `completed`
- `audio_file_url` - Path to uploaded audio file
- `transcript` - For future Deepgram integration
- `audio_duration_seconds` - Calculated duration

**RLS Policies:**
- ESP32 can create/update sessions (no auth required)
- Doctors can view all sessions
- Patients can view their own sessions

### 2. API Endpoint: `/api/session` (POST)
**File:** `app/api/session/route.ts`

**Purpose:** Handle START/STOP events from ESP32

**Request Body:**
```json
{
  "event": "START" | "STOP",
  "session": "1234567890",
  "patient": "A1B2C3D4"  // RFID UID
}
```

**Response (START):**
```json
{
  "success": true,
  "session_id": "uuid",
  "session_id_text": "1234567890",
  "patient_id": "uuid",
  "appointment_id": "uuid" | null,
  "status": "recording",
  "message": "Recording session started"
}
```

**Response (STOP):**
```json
{
  "success": true,
  "session_id": "uuid",
  "status": "uploading",
  "message": "Recording stopped, ready for upload"
}
```

**Features:**
- ✅ Looks up patient by RFID UID
- ✅ Creates session record on START
- ✅ Updates session status on STOP
- ✅ Links to existing appointment if available
- ✅ Returns error if patient not found

### 3. API Endpoint: `/api/upload` (POST)
**File:** `app/api/upload/route.ts`

**Purpose:** Receive audio WAV files from ESP32

**Headers:**
- `X-Session-ID`: Session ID from ESP32
- `X-Patient-ID`: RFID UID (for verification)
- `Content-Type`: `audio/wav`

**Response:**
```json
{
  "success": true,
  "file_url": "/recordings/1234567890.wav",
  "session_id": "uuid",
  "session_id_text": "1234567890",
  "duration_seconds": 125,
  "message": "Audio file uploaded successfully"
}
```

**Features:**
- ✅ Receives WAV file from ESP32
- ✅ Saves to `public/recordings/{session_id}.wav`
- ✅ Calculates audio duration automatically
- ✅ Updates session with file URL and status
- ✅ Creates/updates appointment with audio recording
- ✅ Verifies RFID matches session

### 4. File Storage
- **Location:** `public/recordings/` (local filesystem for now)
- **Format:** WAV files named `{session_id}.wav`
- **Access:** Files accessible at `/recordings/{session_id}.wav`
- **Future:** Can migrate to Supabase Storage later

## ESP32 Integration

### Update ESP32 Code URLs:
```cpp
const char* BACKEND_URL = "http://YOUR_IP:3000/api/session";
const char* UPLOAD_URL = "http://YOUR_IP:3000/api/upload";
```

### Workflow:
1. **ESP32 scans RFID** → Gets RFID UID
2. **ESP32 sends START event** → `POST /api/session` with `{event: "START", session: "...", patient: "RFID_UID"}`
3. **ESP32 records audio** → Saves to SD card
4. **ESP32 sends STOP event** → `POST /api/session` with `{event: "STOP", ...}`
5. **ESP32 uploads audio** → `POST /api/upload` with WAV file + headers
6. **Server processes** → Saves file, updates session, links to appointment

## Database Setup Required

**Run this SQL in your Supabase dashboard:**
```sql
-- Execute: scripts/009_create_recording_sessions.sql
```

This creates the `recording_sessions` table with proper RLS policies.

## Testing

### Test Session API:
```bash
# START event
curl -X POST http://localhost:3000/api/session \
  -H "Content-Type: application/json" \
  -d '{
    "event": "START",
    "session": "test123",
    "patient": "A1B2C3D4"
  }'

# STOP event
curl -X POST http://localhost:3000/api/session \
  -H "Content-Type: application/json" \
  -d '{
    "event": "STOP",
    "session": "test123",
    "patient": "A1B2C3D4"
  }'
```

### Test Upload API:
```bash
curl -X POST http://localhost:3000/api/upload \
  -H "X-Session-ID: test123" \
  -H "X-Patient-ID: A1B2C3D4" \
  -H "Content-Type: audio/wav" \
  --data-binary @test_audio.wav
```

## Next Steps

- ✅ Phase 1: RFID Linking (Complete)
- ✅ Phase 2: Session Management (Complete)
- ⏳ Phase 3: Audio Storage (Using local filesystem for now)
- ⏳ Phase 4: Deepgram Integration (Transcription)
- ⏳ Phase 5: AI Note Generation (Auto-generate from transcript)
- ⏳ Phase 6: Doctor Review Dashboard

## Notes

- Audio files are stored locally in `public/recordings/` for now
- Can migrate to Supabase Storage for production
- Session automatically links to existing appointment if available
- If no appointment exists, one will be created when recording completes
- Audio duration is calculated from WAV file size (16kHz, mono, 16-bit)
