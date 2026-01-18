// Replace your sendToBackend() function with this updated version
// This will display the patient's name when they check in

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
      
      // For START events, extract and show patient name
      if (String(eventType) == "START") {
        // Try to extract patient_name from response
        int nameStart = response.indexOf("\"patient_name\":\"");
        if (nameStart > 0) {
          int nameEnd = response.indexOf("\"", nameStart + 16);
          if (nameEnd > 0) {
            String patientName = response.substring(nameStart + 16, nameEnd);
            Serial.println("✅ Patient checked in: " + patientName);
            
            // Show check-in screen with patient name
            display.clearDisplay();
            
            // Check mark icon (simple checkmark)
            display.drawCircle(64, 12, 6, SSD1306_WHITE);
            display.drawLine(60, 12, 62, 14, SSD1306_WHITE);
            display.drawLine(62, 14, 68, 8, SSD1306_WHITE);
            
            // "Checked In" text
            display.setTextSize(1);
            int16_t x1, y1;
            uint16_t w1, h1;
            display.getTextBounds("Checked In", 0, 0, &x1, &y1, &w1, &h1);
            display.setCursor((128 - w1) / 2, 24);
            display.println("Checked In");
            
            // Patient name (truncate if too long)
            display.setTextSize(1);
            String displayName = patientName;
            if (displayName.length() > 18) {
              displayName = displayName.substring(0, 15) + "...";
            }
            display.getTextBounds(displayName.c_str(), 0, 0, &x1, &y1, &w1, &h1);
            display.setCursor((128 - w1) / 2, 36);
            display.println(displayName);
            
            // "Recording..." text below
            display.setTextSize(1);
            display.getTextBounds("Recording...", 0, 0, &x1, &y1, &w1, &h1);
            display.setCursor((128 - w1) / 2, 50);
            display.println("Recording...");
            
            display.display();
            delay(2500); // Show for 2.5 seconds
          }
        } else {
          // Fallback if patient_name not in response
          Serial.println("✅ Patient checked in (name not in response)");
          showCenteredText("Checked In", "Recording...", 1);
          delay(2000);
        }
      }
      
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
