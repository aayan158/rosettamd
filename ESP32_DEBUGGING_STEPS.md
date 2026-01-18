# Debugging RFID "Patient Not Found" Issue

## Current Problem
ESP32 shows "Invalid Card Not Linked" when scanning RFID `11BC6B98`

## Step 1: Check Next.js Terminal Logs

When you scan the RFID, you should see in the Next.js terminal:
```
Looking up patient for RFID: 11BC6B98
Available RFIDs in database: ['...', '...', ...]
```

**This will tell us:**
- What format the RFID is stored as in the database
- If there's a format mismatch

## Step 2: Verify RFID is Actually Linked

1. Go to `/doctor/patients/rfid` in your browser
2. Check the "Current RFID Links" section
3. Verify the RFID UID matches exactly what you're scanning
4. Note the exact format (uppercase, lowercase, with/without spaces)

## Step 3: Check Serial Monitor Output

When scanning, check the ESP32 Serial Monitor for:
```
📡 Sending START event to backend...
Payload: {"event":"START","session":"...","patient":"11BC6B98"}
Response Code: 404
Response: {"success":false,"error":"Patient not found for this RFID card","rfid":"11BC6B98",...}
```

**Look for:**
- What RFID is being sent in the payload
- What the API response says
- Any error messages

## Step 4: Common Issues & Fixes

### Issue 1: Format Mismatch
**Problem:** RFID stored as `11bc6b98` but scanned as `11BC6B98`
**Fix:** The API normalizes to uppercase, but check database format

### Issue 2: Extra Spaces
**Problem:** RFID stored as ` 11BC6B98 ` (with spaces)
**Fix:** API trims whitespace, but verify database doesn't have spaces

### Issue 3: RFID Not Actually Linked
**Problem:** You think it's linked but it's not
**Fix:** Go to `/doctor/patients/rfid` and verify the link exists

### Issue 4: Case Sensitivity in Database
**Problem:** Database has `11bc6b98` but API searches for `11BC6B98`
**Fix:** Check Supabase - the `rfid_wristband_id` column might be case-sensitive

## Step 5: Manual Database Check

Run this in Supabase SQL Editor:
```sql
SELECT id, full_name, rfid_wristband_id 
FROM patients 
WHERE rfid_wristband_id IS NOT NULL;
```

This shows all linked RFIDs and their exact format.

## Step 6: Test API Directly

Test the API endpoint directly:
```bash
curl -X POST http://localhost:3001/api/session \
  -H "Content-Type: application/json" \
  -d '{"event":"START","session":"test123","patient":"11BC6B98"}'
```

Replace `11BC6B98` with your actual RFID.

## Quick Fix: Re-link the RFID

1. Go to `/doctor/patients/rfid`
2. Unlink the RFID (if it's linked)
3. Re-link it, making sure to enter the RFID exactly as it appears when scanned
4. Check the "Current RFID Links" section to verify format
5. Try scanning again

## Updated ESP32 Code

I've created `ESP32_UPDATED_CODE.cpp` with the updated `sendToBackend()` function that:
- Shows "Checked In" with patient name when successful
- Shows better error messages
- Parses the API response correctly

Replace your `sendToBackend()` function with the one from that file.
