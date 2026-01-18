# ESP32 Code Integration Guide

## Where to Add the API Calls

### Step 1: Update URLs at the top of your ESP32 code

**Find this section:**
```cpp
/* ================== WIFI AP ================== */
const char* AP_SSID = "WingNote";
const char* AP_PASS = "12345678";
const char* BACKEND_URL = "http://192.168.4.2:3000/session";
const char* UPLOAD_URL = "http://192.168.4.2:3000/upload";
```

**Change to:**
```cpp
/* ================== WIFI AP ================== */
  // ✅ Added /api/
```

**Note:** Replace `192.168.4.2` with your actual Next.js server IP address (the IP of the device running `npm run dev`)

---

### Step 2: Update `sendToBackend()` function

**Find this function:**
```cpp
void sendToBackend(const char* eventType) {
  if (WiFi.softAPgetStationNum() == 0) return;

  HTTPClient http;
  http.begin(BACKEND_URL);
  http.addHeader("Content-Type", "application/json");

  String payload =
    "{"
    "\"event\":\"" + String(eventType) + "\","
    "\"session\":\"" + sessionID + "\","
    "\"patient\":\"" + patientID + "\""
    "}";

  http.POST(payload);
  http.end();
}
```

**✅ This function is already correct!** It already sends the right format:
- `event`: "START" or "STOP"
- `session`: sessionID
- `patient`: patientID (RFID UID)

**No changes needed here** - it already matches our API format!

---

### Step 3: Update `uploadAudioFile()` function

**Find this function:**
```cpp
bool uploadAudioFile() {
  if (WiFi.softAPgetStationNum() == 0) {
    Serial.println("No client connected");
    return false;
  }

  String filename = "/" + sessionID + ".wav";
  File file = SD.open(filename, FILE_READ);
 
  if (!file) {
    Serial.println("Failed to open file for upload");
    return false;
  }

  HTTPClient http;
  http.begin(UPLOAD_URL);
  http.addHeader("Content-Type", "audio/wav");
  http.addHeader("X-Session-ID", sessionID);
  http.addHeader("X-Patient-ID", patientID);

  size_t fileSize = file.size();
  uint8_t* buffer = (uint8_t*)malloc(fileSize);
 
  if (!buffer) {
    Serial.println("Failed to allocate upload buffer");
    file.close();
    return false;
  }

  file.read(buffer, fileSize);
  file.close();

  int httpCode = http.POST(buffer, fileSize);
  free(buffer);

  bool success = (httpCode == 200 || httpCode == 201);
 
  if (success) {
    Serial.println("Upload successful");
  } else {
    Serial.println("Upload failed: " + String(httpCode));
  }

  http.end();
  return success;
}
```

**✅ This function is also already correct!** It already:
- Sets `Content-Type: audio/wav`
- Sets `X-Session-ID` header
- Sets `X-Patient-ID` header
- Sends the WAV file

**No changes needed here either!**

---

### Step 4: Where the functions are called in `loop()`

**In your `loop()` function, find this section:**

```cpp
if (currentState == READY) {
  if (!rfid.PICC_IsNewCardPresent()) return;
  if (!rfid.PICC_ReadCardSerial()) return;

  patientID = readRFID();
  sessionID = generateSessionID();

  sendToBackend("START");  // ✅ Step 2 happens HERE - sends START event
  startRecording();

  beep(150);
  currentState = RECORDING;
  lastState = READY;
}
```

**And this section:**
```cpp
else if (currentState == RECORDING) {
  showRecordingScreen();
  recordAudioChunk();

  if (isButtonPressed()) {
    stopRecording();
    sendToBackend("STOP");  // ✅ Sends STOP event HERE

    beep(300);
    currentState = STOPPING;
  }
}
```

**And this section:**
```cpp
else if (currentState == STOPPING) {
  if (uploadAudioFile()) {  // ✅ Step 5 happens HERE - uploads audio
    showCenteredText("Success!", "");
  } else {
    showCenteredText("Failed!", "");
  }
 
  delay(2000);
  currentState = READY;
}
```

---

## Summary: What You Need to Change

### ✅ Only 1 Change Required:

**Update the URLs at the top:**
```cpp
const char* BACKEND_URL = "http://YOUR_IP:3000/api/session";  // Add /api/
const char* UPLOAD_URL = "http://YOUR_IP:3000/api/upload";    // Add /api/
```

**Replace `YOUR_IP` with:**
- The IP address of the device running `npm run dev`
- If ESP32 is connected to your computer's WiFi AP, use your computer's IP on that network
- Example: If your computer is `192.168.4.1`, use that
- Or if Next.js shows `Network: http://169.233.123.127:3001`, use `169.233.123.127:3000` (or `:3001` if that's the port)

### ✅ Everything Else is Already Correct!

Your ESP32 code already:
- ✅ Sends START/STOP events in the correct format
- ✅ Uploads files with the correct headers
- ✅ Uses the right session and patient IDs

---

## Finding Your Next.js Server IP Address

### Method 1: Check Next.js Terminal Output (Easiest)

When you run `npm run dev`, Next.js shows the IP address in the terminal:

```bash
npm run dev
```

**Look for this output:**
```
▲ Next.js 16.0.10 (Turbopack)
  - Local:         http://localhost:3000
  - Network:       http://169.233.123.127:3000    ← This is your IP!
  - Environments: .env.local
```

**Use the "Network" IP address** (e.g., `169.233.123.127`)

### Method 2: Find Your Computer's IP Address

**On macOS/Linux:**
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
```

**On Windows:**
```bash
ipconfig
```
Look for "IPv4 Address" under your active network adapter (usually WiFi or Ethernet)

**Common IP ranges:**
- `192.168.x.x` - Home/office networks
- `169.233.x.x` - Some university networks
- `10.x.x.x` - Corporate networks

### Method 3: Check Your WiFi Network

If your ESP32 creates a WiFi Access Point (AP):
- Your computer connects to the ESP32's AP
- Your computer gets an IP like `192.168.4.2` (the ESP32 is usually `192.168.4.1`)
- Use `192.168.4.2` as your server IP

**To find your IP on the ESP32's network:**
```bash
# macOS/Linux
ifconfig | grep "192.168.4"

# Should show something like:
# inet 192.168.4.2 netmask 0xffffff00
```

## Testing

1. **Make sure your Next.js server is running:**
   ```bash
   npm run dev
   ```

2. **Note the IP address** from the terminal output:
   ```
   - Network: http://YOUR_IP:3000
   ```
   Or find it using Method 2/3 above

3. **Update ESP32 URLs** with that IP:
   ```cpp
   const char* BACKEND_URL = "http://YOUR_IP:3000/api/session";
   const char* UPLOAD_URL = "http://YOUR_IP:3000/api/upload";
   ```

4. **Flash ESP32** and test:
   - Scan RFID card → Should send START event
   - Record audio → Should work normally
   - Press stop button → Should send STOP event
   - Should upload audio file → Should succeed

5. **Check Next.js terminal** for API logs to see if requests are coming through

---

## Troubleshooting

**If upload fails:**
- Check that `public/recordings/` directory exists
- Check Next.js terminal for error messages
- Verify ESP32 can reach your computer's IP address
- Make sure both devices are on the same network

**If session API fails:**
- Verify RFID card is linked to a patient in the app
- Check `/api/rfid/lookup?rfid=YOUR_RFID` returns a patient
- Check Next.js terminal for error messages
