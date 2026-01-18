# Debugging Transcription Display

## Quick Checks

1. **Did you run the SQL migration?**
   - Go to Supabase SQL Editor
   - Run: `scripts/011_add_transcript_to_clinical_notes.sql`
   - Verify: Check if `transcript` column exists in `clinical_notes` table

2. **Is transcription actually running?**
   - Check Next.js terminal after uploading audio
   - Should see transcription API calls
   - Check for any errors

3. **Is transcript being stored?**
   - Go to Supabase → Table Editor → `clinical_notes`
   - Check if `transcript` column has data
   - Also check `recording_sessions` table → `transcript` column

4. **Is the note linked to an appointment?**
   - Transcription only saves if `appointmentId` is provided
   - Check if the note has an `appointment_id`

## Manual Test

1. **Check database directly:**
   ```sql
   SELECT id, appointment_id, transcript 
   FROM clinical_notes 
   WHERE id = 'your-note-id';
   ```

2. **Check recording sessions:**
   ```sql
   SELECT id, appointment_id, transcript, status 
   FROM recording_sessions 
   WHERE appointment_id = 'your-appointment-id';
   ```

3. **Check if transcription API was called:**
   - Look in Next.js terminal for `/api/transcribe` logs
   - Should see "Transcription completed successfully"

## Common Issues

### Issue 1: Column doesn't exist
**Fix:** Run the SQL migration

### Issue 2: Transcription never ran
**Fix:** Check upload endpoint triggered transcription. Look for fetch to `/api/transcribe` in logs

### Issue 3: Transcription failed
**Fix:** Check Deepgram API key is correct, check audio file exists

### Issue 4: Transcript in recording_sessions but not clinical_notes
**Fix:** The code now checks both places, but make sure appointment_id is set correctly
