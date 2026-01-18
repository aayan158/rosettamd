# ESP32 → Next.js Connection Testing Checklist

## Pre-Flight Checks ✅

### 1. Database Setup
- [ ] Run SQL migration: `scripts/009_create_recording_sessions.sql` in Supabase dashboard
- [ ] Verify `recording_sessions` table exists

### 2. Next.js Server
- [ ] Server is running: `npm run dev`
- [ ] Note the IP address from terminal (e.g., `169.233.123.127:3001`)
- [ ] Server shows "Ready" status

### 3. ESP32 Code
- [ ] Updated `BACKEND_URL` to `http://YOUR_IP:PORT/api/session`
- [ ] Updated `UPLOAD_URL` to `http://YOUR_IP:PORT/api/upload`
- [ ] Replaced `YOUR_IP` with actual IP from Next.js terminal
- [ ] Replaced `PORT` with actual port (3000 or 3001)
- [ ] Code compiled and uploaded to ESP32

### 4. RFID Setup
- [ ] At least one patient has an RFID card linked
- [ ] Test RFID lookup: Go to `/doctor/patients/rfid` and verify card is linked
- [ ] Note the RFID UID you'll use for testing

### 5. Network Connection
- [ ] ESP32 WiFi AP is running (SSID: "WingNote")
- [ ] Your computer is connected to ESP32's WiFi AP
- [ ] Your computer can reach the Next.js server IP

---

## Testing Steps

### Test 1: RFID Lookup (Optional but Recommended)
**Before recording, verify the ESP32 can find the patient:**

1. In your ESP32 code, you could add a test function:
```cpp
void testRFIDLookup() {
  HTTPClient http;
  http.begin("http://YOUR_IP:PORT/api/rfid/lookup?rfid=" + patientID);
  int httpCode = http.GET();
  
  if (httpCode == 200) {
    String response = http.getString();
    Serial.println("Patient found: " + response);
  } else {
    Serial.println("Patient not found or error: " + String(httpCode));
  }
  http.end();
}
```

2. Call this in `setup()` or before recording starts
3. Check Serial Monitor for response

### Test 2: START Event
**When ESP32 scans RFID card:**

1. Watch Next.js terminal for incoming request
2. Should see: `POST /api/session`
3. Should return: `{"success": true, "session_id": "...", ...}`
4. Check Serial Monitor on ESP32 for any errors

**Expected Next.js terminal output:**
```
POST /api/session 200 in 45ms
```

**If you see errors:**
- `404` → Check URL is correct (`/api/session` not `/session`)
- `400` → Check JSON format in `sendToBackend()` function
- `404 Patient not found` → RFID card not linked to patient

### Test 3: Recording
**During recording:**

1. ESP32 should display recording screen
2. Timer should be counting up
3. Audio should be saving to SD card
4. No errors in Serial Monitor

### Test 4: STOP Event
**When you press stop button:**

1. Watch Next.js terminal
2. Should see: `POST /api/session` with STOP event
3. Session status should update to "uploading"

### Test 5: Audio Upload
**After STOP event:**

1. Watch Next.js terminal
2. Should see: `POST /api/upload`
3. Should return: `{"success": true, "file_url": "/recordings/...", ...}`
4. Check that file exists: `public/recordings/{session_id}.wav`

**Expected Next.js terminal output:**
```
POST /api/upload 200 in 1234ms
```

**If upload fails:**
- Check `public/recordings/` directory exists
- Check file permissions
- Check ESP32 has enough memory for upload buffer
- Verify file size isn't too large

---

## Debugging Tips

### Check Next.js Logs
Watch your `npm run dev` terminal for:
- Incoming HTTP requests
- Error messages
- Database query errors

### Check ESP32 Serial Monitor
Open Serial Monitor (115200 baud) to see:
- WiFi connection status
- HTTP request/response codes
- Error messages
- Upload progress

### Common Issues

**Issue: "Patient not found"**
- Solution: Link RFID card to patient in `/doctor/patients/rfid`

**Issue: "Connection refused"**
- Solution: Check IP address and port are correct
- Solution: Make sure Next.js server is running
- Solution: Verify computer is on ESP32's WiFi network

**Issue: "Upload failed"**
- Solution: Check `public/recordings/` directory exists
- Solution: Check file size (might be too large)
- Solution: Check ESP32 has enough memory

**Issue: "Session not found" on upload**
- Solution: Make sure START event was sent successfully
- Solution: Check session_id matches between START and UPLOAD

---

## Success Indicators ✅

You'll know it's working when:

1. ✅ ESP32 scans RFID → Next.js receives START event
2. ✅ Recording happens → Audio saves to SD card
3. ✅ Stop button pressed → Next.js receives STOP event
4. ✅ Audio uploads → File appears in `public/recordings/`
5. ✅ Database updated → Session and appointment records created
6. ✅ ESP32 shows "Success!" message

---

## Next Steps After Testing

Once everything works:

1. ✅ Phase 2 Complete - ESP32 can send recordings
2. ⏳ Phase 3 - Set up Supabase Storage (optional, for production)
3. ⏳ Phase 4 - Add Deepgram transcription
4. ⏳ Phase 5 - Auto-generate AI notes from transcripts
5. ⏳ Phase 6 - Doctor dashboard to review recordings

---

## Quick Test Commands

**Test session API manually:**
```bash
curl -X POST http://YOUR_IP:PORT/api/session \
  -H "Content-Type: application/json" \
  -d '{"event":"START","session":"test123","patient":"YOUR_RFID_UID"}'
```

**Test RFID lookup:**
```bash
curl http://YOUR_IP:PORT/api/rfid/lookup?rfid=YOUR_RFID_UID
```

Replace `YOUR_IP`, `PORT`, and `YOUR_RFID_UID` with actual values.
