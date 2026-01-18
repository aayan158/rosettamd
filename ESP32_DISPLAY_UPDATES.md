# ESP32 Display Updates - Patient Check-In

## The Problem

Currently, when an RFID is scanned, the ESP32 doesn't show a check-in message. We need to:
1. Show "Patient checked in" or similar message on the display
2. Parse the patient name from the API response
3. Display the patient name on the screen

## Update ESP32 Code

### 1. Update `sendToBackend()` to Return Success/Failure

**Replace your `sendToBackend()` function with this:**

```cpp
bool sendToBackend(const char* eventType) {
  Serial.println();
  Serial.println("📡 Sending " + String(eventType) + " event to backend...");
  
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("⚠️  WiFi not connected");
    return false;
  }

  HTTPClient http;
  http.begin(BACKEND_URL);
  http.addHeader("Content-Type", "application/json");

  String payload =
    "{"
    "\"event\":\"" + String(eventType) + "\","
    "\"session\":\"" + sessionID + "\","
    "\"patient\":\"" + patientID + "\""
    "}";

  Serial.println("Payload: " + payload);
  int code = http.POST(payload);
  Serial.println("Response Code: " + String(code));
  
  String response = http.getString();
  Serial.println("Response: " + response);
  
  http.end();
  
  // ✅ Only consider 200/201 as success
  bool success = (code == 200 || code == 201);
  
  if (success && String(eventType) == "START") {
    // Extract patient name from response
    int nameStart = response.indexOf("\"patient_name\":\"");
    if (nameStart > 0) {
      int nameEnd = response.indexOf("\"", nameStart + 16);
      if (nameEnd > 0) {
        String patientName = response.substring(nameStart + 16, nameEnd);
        Serial.println("✅ Patient checked in: " + patientName);
        showCenteredText("Checked In", patientName.c_str(), 1);
        delay(2000);
        return true;
      }
    }
    // Fallback if name not in response
    Serial.println("✅ Patient checked in");
    showCenteredText("Checked In", "Recording...", 1);
    delay(2000);
    return true;
  } else if (!success && String(eventType) == "START") {
    // Extract error message if available
    int errorStart = response.indexOf("\"error\":\"");
    String errorMsg = "Invalid Card";
    if (errorStart > 0) {
      int errorEnd = response.indexOf("\"", errorStart + 9);
      if (errorEnd > 0) {
        errorMsg = response.substring(errorStart + 9, errorEnd);
      }
    }
    
    Serial.println("❌ Cannot start recording - patient not found");
    showCenteredText("Error!", errorMsg.c_str(), 1);
    beep(50);
    delay(100);
    beep(50);
    delay(2000);
    return false;
  }
  
  return success;
}
```

**Note:** Change the return type from `void` to `bool` so we can check if it succeeded.

### 2. Update `loop()` to Check Return Value

**Update the READY state handling:**

```cpp
if (currentState == READY) {
  if (!rfid.PICC_IsNewCardPresent()) return;
  if (!rfid.PICC_ReadCardSerial()) return;

  patientID = readRFID();
  sessionID = generateSessionID();

  // ✅ Check if patient check-in succeeded
  if (sendToBackend("START")) {
    // Patient checked in successfully - start recording
    startRecording();
    beep(150);
    currentState = RECORDING;
    lastState = READY;
  } else {
    // Patient not found - stay in READY state
    currentState = READY;
    lastState = READY;
    // Show ready screen again
    showCenteredText("Ready", "Scan Card");
  }
}
```

### 3. Alternative: Simpler Version (Just Show Status)

If parsing JSON is too complex, use this simpler version:

```cpp
bool sendToBackend(const char* eventType) {
  Serial.println();
  Serial.println("📡 Sending " + String(eventType) + " event to backend...");
  
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("⚠️  WiFi not connected");
    return false;
  }

  HTTPClient http;
  http.begin(BACKEND_URL);
  http.addHeader("Content-Type", "application/json");

  String payload =
    "{"
    "\"event\":\"" + String(eventType) + "\","
    "\"session\":\"" + sessionID + "\","
    "\"patient\":\"" + patientID + "\""
    "}";

  Serial.println("Payload: " + payload);
  int code = http.POST(payload);
  Serial.println("Response Code: " + String(code));
  
  String response = http.getString();
  Serial.println("Response: " + response);
  
  http.end();
  
  bool success = (code == 200 || code == 201);
  
  if (success && String(eventType) == "START") {
    Serial.println("✅ Patient checked in successfully");
    showCenteredText("Checked In", "Recording...", 1);
    delay(2000);
    return true;
  } else if (!success && String(eventType) == "START") {
    Serial.println("❌ Patient not found");
    showCenteredText("Error!", "Invalid Card", 1);
    beep(50);
    delay(100);
    beep(50);
    delay(2000);
    return false;
  }
  
  return success;
}
```

## Expected Behavior

**Valid RFID Card:**
1. Scan card → ESP32 sends START event
2. API returns 200 with patient name
3. Display shows: "Checked In" / "Recording..."
4. Recording starts
5. Display shows recording timer

**Invalid RFID Card:**
1. Scan card → ESP32 sends START event
2. API returns 404
3. Display shows: "Error!" / "Invalid Card"
4. Beeps twice
5. Stays in READY state (doesn't start recording)

## Testing

1. Link an RFID card to a patient in `/doctor/patients/rfid`
2. Scan the RFID on ESP32
3. Should see "Checked In" message on display
4. Recording should start after 2 seconds

1. Scan an unlinked RFID
2. Should see "Error! Invalid Card" message
3. Recording should NOT start
