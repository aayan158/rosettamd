# ESP32 Response Handling Fix

## The Problem

Your ESP32 code is showing "successful" for any HTTP response, even when the API returns an error (like "Patient not found"). This is because it only checks if `code > 0`, which is true for any HTTP response (200, 404, 500, etc.).

## The Fix

Update your `sendToBackend()` function to properly check the response:

### Current Code (Problematic):
```cpp
void sendToBackend(const char* eventType) {
  // ...
  int code = http.POST(payload);
  Serial.println("Response Code: " + String(code));
  
  if (code > 0) {  // ❌ This is true for ANY HTTP response (even 404, 500)
    String response = http.getString();
    Serial.println("Response: " + response);
  }
  // ...
}
```

### Fixed Code:
```cpp
void sendToBackend(const char* eventType) {
  Serial.println();
  Serial.println("📡 Sending " + String(eventType) + " event to backend...");
  
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("⚠️  WiFi not connected");
    return;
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
  
  // ✅ Check for actual success (200 or 201)
  if (code == 200 || code == 201) {
    // Parse JSON response to check for success field
    if (response.indexOf("\"success\":true") > 0) {
      Serial.println("✅ " + String(eventType) + " event successful!");
      http.end();
      return; // Success - continue with recording
    } else {
      Serial.println("⚠️  Response indicates failure");
      // Extract error message if available
      int errorStart = response.indexOf("\"error\":\"");
      if (errorStart > 0) {
        int errorEnd = response.indexOf("\"", errorStart + 9);
        String errorMsg = response.substring(errorStart + 9, errorEnd);
        Serial.println("Error: " + errorMsg);
      }
    }
  } else {
    Serial.println("❌ HTTP Error: " + String(code));
    Serial.println("Error details: " + http.errorToString(code));
  }
  
  http.end();
  
  // If we get here and it's a START event, don't start recording
  if (code != 200 && code != 201 && String(eventType) == "START") {
    Serial.println("❌ Cannot start recording - patient not found or error occurred");
    showCenteredText("Error!", "Invalid Card", 1);
    beep(50);
    delay(100);
    beep(50);
    delay(2000);
    // Reset state
    currentState = READY;
    lastState = READY;
    return;
  }
}
```

## Alternative: Simpler Check

If JSON parsing is too complex, you can just check the HTTP status code:

```cpp
void sendToBackend(const char* eventType) {
  // ... existing code ...
  
  int code = http.POST(payload);
  String response = http.getString();
  
  Serial.println("Response Code: " + String(code));
  Serial.println("Response: " + response);
  
  // ✅ Only consider 200/201 as success
  if (code == 200 || code == 201) {
    Serial.println("✅ " + String(eventType) + " event successful!");
  } else {
    Serial.println("❌ " + String(eventType) + " event failed!");
    Serial.println("Error Code: " + String(code));
    
    // For START events, don't proceed with recording
    if (String(eventType) == "START") {
      Serial.println("❌ Cannot start recording - patient not found");
      showCenteredText("Error!", "Invalid Card", 1);
      beep(50);
      delay(100);
      beep(50);
      delay(2000);
      currentState = READY;
      lastState = READY;
      return;
    }
  }
  
  http.end();
}
```

## Update Your ESP32 Code

Replace your `sendToBackend()` function with one of the versions above. The simpler version (just checking status codes) is easier and should work fine.

## Expected Behavior After Fix

**Valid RFID (linked to patient):**
- Response Code: `200`
- Response: `{"success":true,"session_id":"...","message":"Recording session started"}`
- ✅ Recording starts

**Invalid RFID (not linked):**
- Response Code: `404`
- Response: `{"success":false,"error":"Patient not found for this RFID card","rfid":"XXXX"}`
- ❌ Shows error on display, doesn't start recording

## Testing

1. Scan an unlinked RFID card
2. Check Serial Monitor - should see `Response Code: 404`
3. ESP32 should show "Error! Invalid Card" on display
4. Recording should NOT start

1. Scan a linked RFID card
2. Check Serial Monitor - should see `Response Code: 200`
3. ESP32 should start recording normally
