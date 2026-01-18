# Prompt for Claude: Update ESP32 Code to Display Patient Name

Copy and paste this entire prompt to Claude:

---

## Task: Update ESP32 sendToBackend() Function to Display Patient Name

I have an ESP32 medical recorder that scans RFID cards and sends events to a Next.js API. The API returns a JSON response with `patient_name` when a patient checks in. I need to update the `sendToBackend()` function to:

1. Extract the `patient_name` from the API response
2. Display it on the OLED display with a check-in screen
3. Show the patient's name before starting recording

### Current API Response Format

When scanning a valid RFID card, the API returns:
```json
{
  "success": true,
  "session_id": "...",
  "patient_id": "...",
  "patient_name": "John Doe",
  "appointment_id": "...",
  "status": "recording",
  "message": "Patient checked in successfully"
}
```

### Display Requirements

When a patient successfully checks in (START event with HTTP 200/201), show:
- A checkmark icon at the top
- "Checked In" text
- The patient's name (truncate if longer than 18 characters)
- "Recording..." text below
- Display for 2.5 seconds, then proceed to recording

### Current sendToBackend() Function

Here's my current function (it returns `bool` and checks for success):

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
  String response = http.getString();
  
  Serial.println("Response Code: " + String(code));
  Serial.println("Response: " + response);
  
  http.end();
  
  // ✅ Only consider 200/201 as success
  if (code == 200 || code == 201) {
    // Check if response contains success:true
    if (response.indexOf("\"success\":true") > 0) {
      Serial.println("✅ " + String(eventType) + " event successful!");
      return true;
    } else {
      Serial.println("⚠️  Response indicates failure");
      // Extract error message if available
      int errorStart = response.indexOf("\"error\":\"");
      String errorMsg = "Unknown Error";
      if (errorStart > 0) {
        int errorEnd = response.indexOf("\"", errorStart + 9);
        if (errorEnd > 0) {
          errorMsg = response.substring(errorStart + 9, errorEnd);
        }
      }
      Serial.println("Error: " + errorMsg);
      
      if (String(eventType) == "START") {
        showErrorScreen("Error", errorMsg.c_str());
        beep(50);
        delay(100);
        beep(50);
        delay(2000);
      }
      
      return false;
    }
  } else {
    Serial.println("❌ HTTP Error: " + String(code));
    
    if (String(eventType) == "START") {
      // Extract error message from response
      int errorStart = response.indexOf("\"error\":\"");
      String errorMsg = "HTTP " + String(code);
      if (errorStart > 0) {
        int errorEnd = response.indexOf("\"", errorStart + 9);
        if (errorEnd > 0) {
          errorMsg = response.substring(errorStart + 9, errorEnd);
        }
      }
      
      showErrorScreen("Error", errorMsg.c_str());
      beep(50);
      delay(100);
      beep(50);
      delay(2000);
    }
    
    return false;
  }
}
```

### Available Display Functions

I have these display helper functions available:
- `display.clearDisplay()` - Clear the display
- `display.setTextSize(size)` - Set text size (1 or 2)
- `display.setCursor(x, y)` - Set cursor position
- `display.println(text)` - Print text
- `display.display()` - Update the display
- `display.getTextBounds(text, x, y, &x1, &y1, &w, &h)` - Get text bounds for centering
- `display.drawCircle(x, y, radius, color)` - Draw circle
- `display.drawLine(x1, y1, x2, y2, color)` - Draw line
- `SSD1306_WHITE` - Color constant

### Requirements

1. **Extract patient_name**: Parse `"patient_name":"..."` from the JSON response
2. **Display check-in screen**: Show checkmark, "Checked In", patient name, and "Recording..."
3. **Truncate long names**: If patient name > 18 characters, truncate to 15 + "..."
4. **Timing**: Display for 2.5 seconds (delay(2500)) before returning true
5. **Only for START events**: Only show this for START events, not STOP events
6. **Error handling**: Keep existing error handling for invalid cards
7. **Fallback**: If patient_name not found in response, show "Checked In" / "Recording..." (existing behavior)

### Expected Display Layout

```
     ✓ (checkmark icon at top center)
     
  Checked In (centered)
  
  [Patient Name] (centered, truncated if needed)
  
  Recording... (centered at bottom)
```

### Notes

- The display is 128x64 pixels
- Use `display.getTextBounds()` to center text properly
- The function should return `true` on success, `false` on failure
- Keep all existing Serial.println() debug messages
- Maintain the existing error handling logic

Please provide the complete updated `sendToBackend()` function with patient name display functionality.

---
