#include <WiFi.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <SD.h>
#include <MFRC522.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <driver/i2s.h>
#include <esp_log.h>

/* ================== WIFI STATION (Connect to Phone Hotspot) ================== */
// ⚙️ UPDATE THESE WITH YOUR PHONE'S HOTSPOT DETAILS
const char* WIFI_SSID = "YOUR_WIFI_SSID";                                 // Your phone's hotspot name
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";             // Your phone's hotspot password

// ⚙️ UPDATE THIS WITH THE LAN IP OF THE COMPUTER RUNNING NEXT.JS
// Find it with: ifconfig | grep "inet "
// Common formats: 172.20.10.x (iPhone hotspot) or 192.168.43.x (Android hotspot)
const char* SERVER_HOST = "YOUR_COMPUTER_IP";
const int   SERVER_PORT = 3001;

const String BACKEND_URL = String("http://") + SERVER_HOST + ":" + SERVER_PORT + "/api/session";

/* ================== PINS ================== */
#define OLED_SDA 21
#define OLED_SCL 22
#define STOP_BUTTON 32
#define BUZZER_PIN 25
#define RFID_SS   5
#define RFID_RST  27

/* SD (custom SPI) */
#define SD_CS   13
#define SD_SCK  16
#define SD_MISO 17
#define SD_MOSI 4

/* MIC (RIGHT channel) */
#define MIC_SCK 14
#define MIC_WS  15
#define MIC_SD  33

SPIClass sdSPI(HSPI);

/* ================== OBJECTS ================== */
Adafruit_SSD1306 display(128, 64, &Wire, -1);
MFRC522 rfid(RFID_SS, RFID_RST);
File audioFile;

/* ================== STATE ================== */
enum State { READY, RECORDING, STOPPING };
State currentState = READY;
State lastState = READY;

String sessionID = "";
String patientID = "";
String patientName = "";

bool isRecording = false;
int bytesWritten = 0;
unsigned long recordingStartTime = 0;
int uploadProgress = 0;

/* ================== AUDIO CONFIG ================== */
#define SAMPLE_RATE 16000
#define AUDIO_BUF_SAMPLES 256

int32_t i2sBuffer[AUDIO_BUF_SAMPLES * 2];
int16_t pcmBuffer[AUDIO_BUF_SAMPLES];

// Audio level for waveform
int16_t audioLevel = 0;
int16_t waveformHistory[64];
int waveformIndex = 0;

/* ================== ANIMATION HELPERS ================== */
void drawStatusBar() {
  // Top status bar with WiFi indicator
  if (WiFi.status() == WL_CONNECTED) {
    int rssi = WiFi.RSSI();
    int bars = 3;
    if (rssi < -80) bars = 1;
    else if (rssi < -70) bars = 2;
    
    // Small WiFi icon in top-right
    int x = 118, y = 2;
    for (int i = 0; i < bars; i++) {
      int h = 2 + i * 2;
      display.fillRect(x - i * 3, y + 6 - h, 2, h, SSD1306_WHITE);
    }
  }
  
  // Draw separator line
  display.drawFastHLine(0, 10, 128, SSD1306_WHITE);
}

void drawStethoscopeIcon(int x, int y, int size) {
  // Stethoscope icon for medical theme
  // Earpieces
  display.drawCircle(x - size, y, size/3, SSD1306_WHITE);
  display.drawCircle(x + size, y, size/3, SSD1306_WHITE);
  
  // Tubes
  display.drawLine(x - size, y + size/3, x - size/2, y + size, SSD1306_WHITE);
  display.drawLine(x + size, y + size/3, x + size/2, y + size, SSD1306_WHITE);
  
  // Y junction
  display.drawLine(x - size/2, y + size, x, y + size*2, SSD1306_WHITE);
  display.drawLine(x + size/2, y + size, x, y + size*2, SSD1306_WHITE);
  
  // Chest piece
  display.drawCircle(x, y + size*2 + size, size, SSD1306_WHITE);
  display.drawCircle(x, y + size*2 + size, size/2, SSD1306_WHITE);
}

void drawHeartbeatLine(int y, int progress) {
  // Animated EKG-style heartbeat line
  int segments = 10;
  for (int i = 0; i < segments; i++) {
    int x1 = i * 12;
    int x2 = (i + 1) * 12;
    int y1 = y;
    int y2 = y;
    
    // Create heartbeat pattern
    if (i == progress % segments) {
      y1 = y - 8;  // Spike up
    } else if (i == (progress - 1 + segments) % segments) {
      y1 = y + 4;  // Dip down
    }
    
    if ((i + 1) == progress % segments) {
      y2 = y - 8;
    } else if ((i + 1) == (progress - 1 + segments) % segments) {
      y2 = y + 4;
    }
    
    display.drawLine(x1, y1, x2, y2, SSD1306_WHITE);
  }
}

void drawCardIcon(int x, int y) {
  // RFID card icon
  display.drawRect(x - 10, y - 7, 20, 14, SSD1306_WHITE);
  display.drawRect(x - 9, y - 6, 18, 12, SSD1306_WHITE);
  
  // Chip
  display.fillRect(x - 4, y - 3, 8, 6, SSD1306_WHITE);
  
  // Waves (RFID signal) - centered on card
  for (int i = 1; i <= 3; i++) {
    int offset = (millis() / 200 + i) % 4;
    if (offset < 2) {
      display.drawCircle(x, y, 8 + i * 4, SSD1306_WHITE);
    }
  }
}

void drawUserIcon(int x, int y) {
  // User/patient icon
  display.fillCircle(x, y - 2, 3, SSD1306_WHITE);  // Head
  display.drawCircle(x, y + 4, 5, SSD1306_WHITE);  // Body
  display.drawLine(x - 5, y + 9, x - 3, y + 5, SSD1306_WHITE);  // Left arm
  display.drawLine(x + 5, y + 9, x + 3, y + 5, SSD1306_WHITE);  // Right arm
}

void drawUploadIcon(int x, int y, bool animated) {
  // Cloud with upload arrow
  display.drawCircle(x - 4, y + 2, 3, SSD1306_WHITE);
  display.drawCircle(x + 4, y + 2, 3, SSD1306_WHITE);
  display.drawCircle(x, y, 4, SSD1306_WHITE);
  display.fillRect(x - 6, y + 2, 12, 4, SSD1306_WHITE);
  
  // Animated arrow
  int offset = animated ? (millis() / 300) % 3 : 0;
  display.fillTriangle(x, y + 4 - offset, x - 2, y + 7 - offset, x + 2, y + 7 - offset, SSD1306_WHITE);
  display.fillRect(x - 1, y + 6 - offset, 2, 4, SSD1306_WHITE);
}

void drawCheckmark(int x, int y, int size, int animProgress) {
  // Animated checkmark (draws progressively)
  int step1 = min(animProgress, size/2);
  int step2 = max(0, min(animProgress - size/2, size));
  
  // Draw stem
  for (int i = 0; i < step1; i++) {
    display.drawPixel(x - size/2 + i, y + i, SSD1306_WHITE);
    display.drawPixel(x - size/2 + i + 1, y + i, SSD1306_WHITE);
  }
  
  // Draw top
  for (int i = 0; i < step2; i++) {
    display.drawPixel(x + i, y + size/2 - i, SSD1306_WHITE);
    display.drawPixel(x + i + 1, y + size/2 - i, SSD1306_WHITE);
  }
}

void drawErrorX(int x, int y, int size, int animProgress) {
  // Animated X (draws progressively)
  int step = min(animProgress, size);
  
  for (int i = 0; i < step; i++) {
    // Top-left to bottom-right
    display.drawPixel(x - size/2 + i, y - size/2 + i, SSD1306_WHITE);
    display.drawPixel(x - size/2 + i + 1, y - size/2 + i, SSD1306_WHITE);
    
    // Top-right to bottom-left
    display.drawPixel(x + size/2 - i, y - size/2 + i, SSD1306_WHITE);
    display.drawPixel(x + size/2 - i - 1, y - size/2 + i, SSD1306_WHITE);
  }
}

void drawWaveform(int startX, int startY, int width, int height) {
  // Draw audio waveform from history
  for (int i = 0; i < width - 1; i++) {
    int idx1 = (waveformIndex + i) % 64;
    int idx2 = (waveformIndex + i + 1) % 64;
    
    int y1 = startY + height/2 - map(waveformHistory[idx1], -32768, 32767, -height/2, height/2);
    int y2 = startY + height/2 - map(waveformHistory[idx2], -32768, 32767, -height/2, height/2);
    
    y1 = constrain(y1, startY, startY + height);
    y2 = constrain(y2, startY, startY + height);
    
    display.drawLine(startX + i, y1, startX + i + 1, y2, SSD1306_WHITE);
  }
}

void drawProgressBar(int x, int y, int width, int height, int percentage) {
  // Draw rounded progress bar
  display.drawRoundRect(x, y, width, height, 2, SSD1306_WHITE);
  
  if (percentage > 0) {
    int fillWidth = map(percentage, 0, 100, 0, width - 4);
    display.fillRoundRect(x + 2, y + 2, fillWidth, height - 4, 1, SSD1306_WHITE);
  }
}

/* ================== ENHANCED BOOT ANIMATION ================== */
void bootAnimation() {
  // Phase 1: Heartbeat pulse
  for (int pulse = 0; pulse < 2; pulse++) {
    for (int i = 0; i < 20; i++) {
      display.clearDisplay();
      drawHeartbeatLine(32, i);
      display.display();
      delay(50);
    }
  }
  
  delay(200);
  
  // Phase 2: Stethoscope icon grows
  for (int size = 2; size <= 10; size += 2) {
    display.clearDisplay();
    drawStethoscopeIcon(64, 10, size);
    display.display();
    delay(80);
  }
  
  delay(300);
  
  // Phase 3: RosettaMD text fade-in with pulse
  for (int intensity = 0; intensity < 3; intensity++) {
    display.clearDisplay();
    drawStethoscopeIcon(64, 10, 10);
    
    display.setTextSize(2);
    display.setTextColor(SSD1306_WHITE);
    
    int16_t x, y;
    uint16_t w, h;
    display.getTextBounds("RosettaMD", 0, 0, &x, &y, &w, &h);
    display.setCursor((128 - w) / 2, 38);
    display.println("RosettaMD");
    display.display();
    delay(150);
    
    if (intensity < 2) {
      display.clearDisplay();
      drawStethoscopeIcon(64, 10, 10);
      display.display();
      delay(75);
    }
  }
  
  delay(800);
  
  // Phase 4: Version text
  display.setTextSize(1);
  int16_t x2, y2;
  uint16_t w2, h2;
  display.getTextBounds("v1.0", 0, 0, &x2, &y2, &w2, &h2);
  display.setCursor((128 - w2) / 2, 56);
  display.println("v1.0");
  display.display();
  delay(1000);
  
  // Phase 5: Combined initialization and WiFi connection with animated progress
  for (int progress = 0; progress <= 100; progress += 5) {
    display.clearDisplay();
    
    // Status message based on progress
    display.setTextSize(1);
    int16_t x3, y3;
    uint16_t w3, h3;
    
    String statusText;
    if (progress < 40) {
      statusText = "Initializing...";
    } else if (progress < 80) {
      statusText = "Connecting to WiFi";
    } else {
      statusText = "Almost ready...";
    }
    
    display.getTextBounds(statusText.c_str(), 0, 0, &x3, &y3, &w3, &h3);
    display.setCursor((128 - w3) / 2, 25);
    display.println(statusText);
    
    // Progress bar
    drawProgressBar(14, 38, 100, 10, progress);
    
    // Percentage text
    String percentText = String(progress) + "%";
    display.setTextSize(1);
    display.getTextBounds(percentText.c_str(), 0, 0, &x3, &y3, &w3, &h3);
    display.setCursor((128 - w3) / 2, 52);
    display.println(percentText);
    
    display.display();
    delay(30);
  }
  
  delay(300);
}

/* ================== ENHANCED READY SCREEN ================== */
void showReadyScreen() {
  static unsigned long lastUpdate = 0;
  static int animFrame = 0;
  
  if (millis() - lastUpdate > 100) {
    display.clearDisplay();
    
    // RosettaMD title at top
    display.setTextSize(2);
    int16_t x, y;
    uint16_t w, h;
    display.getTextBounds("RosettaMD", 0, 0, &x, &y, &w, &h);
    display.setCursor((128 - w) / 2, 2);
    display.println("RosettaMD");
    
    // Separator line
    display.drawFastHLine(0, 18, 128, SSD1306_WHITE);
    
    // Animated card icon
    drawCardIcon(64, 35);
    
    // "Tap Card to Begin" text
    display.setTextSize(1);
    display.getTextBounds("Tap Card to Begin", 0, 0, &x, &y, &w, &h);
    display.setCursor((128 - w) / 2, 54);
    display.println("Tap Card to Begin");
    
    display.display();
    
    animFrame++;
    lastUpdate = millis();
  }
}

/* ================== RECORDING SCREEN (CLASSIC) ================== */
void showRecordingScreen() {
  unsigned long elapsed = millis() - recordingStartTime;
  String timeStr = formatTime(elapsed);
  
  display.clearDisplay();
  
  // Recording indicator (blinking red circle)
  if ((millis() / 500) % 2 == 0) {
    display.fillCircle(10, 10, 4, SSD1306_WHITE);
  }
  display.drawCircle(10, 10, 5, SSD1306_WHITE);
  
  // REC text
  display.setTextSize(1);
  display.setCursor(20, 6);
  display.println("REC");
  
  // Timer (large)
  display.setTextSize(2);
  int16_t x, y;
  uint16_t w, h;
  display.getTextBounds(timeStr.c_str(), 0, 0, &x, &y, &w, &h);
  display.setCursor((128 - w) / 2, 24);
  display.println(timeStr);
  
  // Patient Name (small)
  display.setTextSize(1);
  String displayName = patientName;
  if (displayName.length() > 18) {
    displayName = displayName.substring(0, 18);
  }
  display.getTextBounds(displayName.c_str(), 0, 0, &x, &y, &w, &h);
  display.setCursor((128 - w) / 2, 50);
  display.println(displayName);
  
  display.display();
}

/* ================== ENHANCED UPLOAD SCREEN ================== */
void showUploadScreen(int progress) {
  display.clearDisplay();
  
  // Status bar
  drawStatusBar();
  
  // Animated upload icon (moved up)
  drawUploadIcon(64, 18, true);
  
  // "Uploading..." text
  display.setTextSize(1);
  int16_t x, y;
  uint16_t w, h;
  display.getTextBounds("Uploading...", 0, 0, &x, &y, &w, &h);
  display.setCursor((128 - w) / 2, 32);
  display.println("Uploading...");
  
  // Progress bar
  drawProgressBar(14, 42, 100, 6, progress);
  
  // Percentage
  String percentText = String(progress) + "%";
  display.setTextSize(1);
  display.getTextBounds(percentText.c_str(), 0, 0, &x, &y, &w, &h);
  display.setCursor((128 - w) / 2, 51);
  display.println(percentText);
  
  display.display();
}

/* ================== ENHANCED SUCCESS SCREEN ================== */
void showSuccessScreen() {
  // Animated checkmark
  for (int anim = 0; anim <= 20; anim++) {
    display.clearDisplay();
    
    // Draw checkmark progressively (centered)
    drawCheckmark(64, 26, 16, anim);
    
    display.display();
    delay(30);
  }
  
  delay(200);
  
  // Add text with bounce effect
  for (int bounce = 0; bounce < 2; bounce++) {
    display.clearDisplay();
    drawCheckmark(64, 26, 16, 20);
    
    display.setTextSize(2);
    int16_t x, y;
    uint16_t w, h;
    display.getTextBounds("Success!", 0, 0, &x, &y, &w, &h);
    display.setCursor((128 - w) / 2, 46);
    display.println("Success!");
    
    display.display();
    delay(100);
    
    if (bounce < 1) {
      display.clearDisplay();
      drawCheckmark(64, 26, 16, 20);
      display.display();
      delay(50);
    }
  }
  
  delay(1500);
}

/* ================== ENHANCED ERROR SCREEN ================== */
void showErrorScreen(const char* line1, const char* line2) {
  // Quick animated X (snappy)
  for (int anim = 0; anim <= 20; anim += 4) {
    display.clearDisplay();
    
    // Draw X progressively
    drawErrorX(40, 20, 16, anim);
    drawErrorX(88, 20, 16, anim);
    
    display.display();
    delay(15);
  }
  
  delay(100);
  
  // Error text
  display.setTextSize(2);
  int16_t x1, y1;
  uint16_t w1, h1;
  display.getTextBounds(line1, 0, 0, &x1, &y1, &w1, &h1);
  display.setCursor((128 - w1) / 2, 36);
  display.println(line1);
  
  // Subtitle
  if (line2 && strlen(line2) > 0) {
    display.setTextSize(1);
    int16_t x2, y2;
    uint16_t w2, h2;
    display.getTextBounds(line2, 0, 0, &x2, &y2, &w2, &h2);
    display.setCursor((128 - w2) / 2, 54);
    display.println(line2);
  }
  
  display.display();
  
  // Error buzzer sound (3 quick beeps)
  beep(100);
  delay(80);
  beep(100);
  delay(80);
  beep(100);
}

/* ================== ORIGINAL HELPERS ================== */
String formatTime(unsigned long milliseconds) {
  unsigned long seconds = milliseconds / 1000;
  unsigned long minutes = seconds / 60;
  unsigned long hours = minutes / 60;
  
  seconds = seconds % 60;
  minutes = minutes % 60;
  
  char timeStr[12];
  if (hours > 0) {
    sprintf(timeStr, "%02lu:%02lu:%02lu", hours, minutes, seconds);
  } else {
    sprintf(timeStr, "%02lu:%02lu", minutes, seconds);
  }
  
  return String(timeStr);
}

void beep(int ms) {
  digitalWrite(BUZZER_PIN, HIGH);
  delay(ms);
  digitalWrite(BUZZER_PIN, LOW);
}

bool isButtonPressed() {
  if (digitalRead(STOP_BUTTON) == LOW) {
    delay(50);
    if (digitalRead(STOP_BUTTON) == LOW) {
      while (digitalRead(STOP_BUTTON) == LOW) delay(10);
      return true;
    }
  }
  return false;
}

String generateSessionID() {
  return String(millis());
}

String readRFID() {
  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) uid += "0";
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  uid.toUpperCase();
  return uid;
}

/* ================== WAV HEADER ================== */
void writeWavHeader(File file, int dataSize) {
  byte header[44];
  int byteRate = SAMPLE_RATE * 2;

  memcpy(header, "RIFF", 4);
  *(int*)(header + 4) = 36 + dataSize;
  memcpy(header + 8, "WAVEfmt ", 8);
  *(int*)(header + 16) = 16;
  *(short*)(header + 20) = 1;
  *(short*)(header + 22) = 1;
  *(int*)(header + 24) = SAMPLE_RATE;
  *(int*)(header + 28) = byteRate;
  *(short*)(header + 32) = 2;
  *(short*)(header + 34) = 16;
  memcpy(header + 36, "data", 4);
  *(int*)(header + 40) = dataSize;

  file.seek(0);
  file.write(header, 44);
}

/* ================== AUDIO ================== */
void startRecording() {
  String filename = "/" + sessionID + ".wav";
  audioFile = SD.open(filename, FILE_WRITE);
  for (int i = 0; i < 44; i++) audioFile.write(0);

  bytesWritten = 0;
  isRecording = true;
  recordingStartTime = millis();
  
  // Initialize waveform history
  for (int i = 0; i < 64; i++) {
    waveformHistory[i] = 0;
  }
  waveformIndex = 0;
  
  Serial.println("===========================================");
  Serial.println("📝 RECORDING STARTED");
  Serial.println("===========================================");
  Serial.println("Patient Name: " + patientName);
  Serial.println("Patient ID:   " + patientID);
  Serial.println("Session ID:   " + sessionID);
  Serial.println("Filename:     " + filename);
  Serial.println("===========================================");
}

void recordAudioChunk() {
  if (!isRecording) return;

  size_t bytesRead;
  i2s_read(I2S_NUM_0, i2sBuffer, sizeof(i2sBuffer), &bytesRead, 0);

  int samples = bytesRead / 8;
  int32_t sum = 0;
  
  for (int i = 0; i < samples; i++) {
    pcmBuffer[i] = i2sBuffer[i * 2 + 1] >> 14;
    sum += abs(pcmBuffer[i]);
  }

  // Calculate average audio level for waveform
  if (samples > 0) {
    audioLevel = sum / samples;
    waveformHistory[waveformIndex] = audioLevel;
    waveformIndex = (waveformIndex + 1) % 64;
  }

  audioFile.write((uint8_t*)pcmBuffer, samples * 2);
  bytesWritten += samples * 2;
}

void stopRecording() {
  isRecording = false;
  writeWavHeader(audioFile, bytesWritten);
  audioFile.close();
  
  unsigned long duration = millis() - recordingStartTime;
  
  Serial.println("===========================================");
  Serial.println("⏹️  RECORDING STOPPED");
  Serial.println("===========================================");
  Serial.println("Patient Name: " + patientName);
  Serial.println("Patient ID:   " + patientID);
  Serial.println("Session ID:   " + sessionID);
  Serial.println("Duration:     " + formatTime(duration));
  Serial.println("File Size:    " + String(bytesWritten) + " bytes");
  Serial.println("===========================================");
}

/* ================== BACKEND ================== */
String extractJsonValue(String json, String key) {
  String searchKey = "\"" + key + "\":\"";
  int startIndex = json.indexOf(searchKey);
  if (startIndex == -1) return "";
  
  startIndex += searchKey.length();
  int endIndex = json.indexOf("\"", startIndex);
  if (endIndex == -1) return "";
  
  return json.substring(startIndex, endIndex);
}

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
  
  if (code == 200 || code == 201) {
    if (response.indexOf("\"success\":true") > 0) {
      Serial.println("✅ " + String(eventType) + " event successful!");
      
      if (String(eventType) == "START") {
        String name = extractJsonValue(response, "patient_name");
        if (name.length() > 0) {
          patientName = name;
          Serial.println("Patient Name: " + patientName);
        }
      }
      
      return true;
    } else {
      Serial.println("⚠️  Response indicates failure");
      int errorStart = response.indexOf("\"error\":\"");
      if (errorStart > 0) {
        int errorEnd = response.indexOf("\"", errorStart + 9);
        String errorMsg = response.substring(errorStart + 9, errorEnd);
        Serial.println("Error: " + errorMsg);
      }
      return false;
    }
  } else {
    Serial.println("❌ HTTP Error: " + String(code));
    return false;
  }
}

/* ================== FILE UPLOAD ================== */
bool uploadAudioFile() {
  Serial.println();
  Serial.println("===========================================");
  Serial.println("📤 STARTING FILE UPLOAD");
  Serial.println("===========================================");
  Serial.println("Patient Name: " + patientName);
  Serial.println("Patient ID:   " + patientID);
  Serial.println("Session ID:   " + sessionID);
  
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("❌ ERROR: WiFi not connected");
    Serial.println("===========================================");
    return false;
  }
  Serial.println("✅ WiFi connected");

  String filename = "/" + sessionID + ".wav";
  File file = SD.open(filename, FILE_READ);
  
  if (!file) {
    Serial.println("❌ ERROR: Failed to open file: " + filename);
    Serial.println("===========================================");
    return false;
  }
  Serial.println("✅ File opened: " + filename);

  size_t fileSize = file.size();
  Serial.println("File Size:    " + String(fileSize) + " bytes");

  WiFiClient client;
  
  if (!client.connect(SERVER_HOST, SERVER_PORT)) {
    Serial.println("❌ ERROR: Connection to server failed");
    file.close();
    Serial.println("===========================================");
    return false;
  }
  Serial.println("✅ Connected to server");

  client.println("POST /api/upload HTTP/1.1");
  client.println(String("Host: ") + SERVER_HOST + ":" + SERVER_PORT);
  client.println("Content-Type: audio/wav");
  client.println("X-Session-ID: " + sessionID);
  client.println("X-Patient-ID: " + patientID);
  client.println("Content-Length: " + String(fileSize));
  client.println("Connection: close");
  client.println();

  Serial.println("📡 Sending file in chunks...");
  
  const size_t CHUNK_SIZE = 2048;
  uint8_t buffer[CHUNK_SIZE];
  size_t bytesUploaded = 0;
  
  while (file.available()) {
    size_t bytesToRead = min((size_t)file.available(), CHUNK_SIZE);
    size_t bytesRead = file.read(buffer, bytesToRead);
    
    size_t totalWritten = 0;
    while (totalWritten < bytesRead) {
      size_t bytesWritten = client.write(buffer + totalWritten, bytesRead - totalWritten);
      if (bytesWritten == 0) {
        Serial.println("❌ ERROR: Write failed at " + String(bytesUploaded + totalWritten) + " bytes");
        file.close();
        client.stop();
        Serial.println("===========================================");
        return false;
      }
      totalWritten += bytesWritten;
      delay(1);
    }
    
    bytesUploaded += bytesRead;
    
    // Update progress on display
    int progress = (bytesUploaded * 100) / fileSize;
    uploadProgress = progress;
    showUploadScreen(progress);
    
    if (bytesUploaded % 10240 == 0 || bytesUploaded == fileSize) {
      Serial.println("Progress: " + String(bytesUploaded) + " / " + String(fileSize) + " bytes (" + String(progress) + "%)");
    }
    
    delay(5);
  }
  
  file.close();
  Serial.println("✅ File upload complete");

  Serial.println("📥 Reading server response...");
  unsigned long timeout = millis();
  while (client.available() == 0) {
    if (millis() - timeout > 5000) {
      Serial.println("❌ ERROR: Server response timeout");
      client.stop();
      Serial.println("===========================================");
      return false;
    }
    delay(10);
  }

  String responseLine = client.readStringUntil('\n');
  Serial.println("Response: " + responseLine);
  
  bool success = (responseLine.indexOf("200") > 0 || responseLine.indexOf("201") > 0);
  
  while (client.available()) {
    String line = client.readStringUntil('\n');
    if (line.length() > 1) {
      Serial.println(line);
    }
  }
  
  client.stop();
  
  if (success) {
    Serial.println("✅ UPLOAD SUCCESSFUL!");
  } else {
    Serial.println("❌ UPLOAD FAILED!");
  }
  Serial.println("===========================================");

  return success;
}

/* ================== WIFI CONNECTION ================== */
void connectToWiFi() {
  Serial.println();
  Serial.println("===========================================");
  Serial.println("📶 CONNECTING TO WIFI");
  Serial.println("===========================================");
  Serial.println("SSID: " + String(WIFI_SSID));
  Serial.println("Password Length: " + String(strlen(WIFI_PASSWORD)) + " chars");
  
  WiFi.disconnect(true);
  delay(500);
  
  WiFi.setSleep(false);
  WiFi.mode(WIFI_STA);
  delay(100);
  
  for (int retry = 0; retry < 3; retry++) {
    if (retry > 0) {
      Serial.println("\n⚠️  Retry attempt " + String(retry + 1) + " of 3...");
      WiFi.disconnect(true);
      delay(1000);
    }
    
    Serial.println("Attempting connection...");
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    
    int attempts = 0;
    while (WiFi.status() != WL_CONNECTED && attempts < 20) {
      delay(500);
      Serial.print(".");
      Serial.print(" [");
      Serial.print(WiFi.status());
      Serial.print("] ");
      attempts++;
      
      // Unified loading screen
      display.clearDisplay();
      
      // Title
      display.setTextSize(1);
      int16_t x, y;
      uint16_t w, h;
      display.getTextBounds("Connecting to WiFi", 0, 0, &x, &y, &w, &h);
      display.setCursor((128 - w) / 2, 25);
      display.println("Connecting to WiFi");
      
      // Progress bar (animated)
      int progress = (attempts * 100) / 20;
      drawProgressBar(14, 38, 100, 10, progress);
      
      // Percentage
      String percentText = String(progress) + "%";
      display.setTextSize(1);
      display.getTextBounds(percentText.c_str(), 0, 0, &x, &y, &w, &h);
      display.setCursor((128 - w) / 2, 52);
      display.println(percentText);
      
      display.display();
    }
    
    Serial.println();
    
    if (WiFi.status() == WL_CONNECTED) {
      Serial.println("✅ WiFi Connected!");
      Serial.println("IP Address: " + WiFi.localIP().toString());
      Serial.println("Signal Strength (RSSI): " + String(WiFi.RSSI()) + " dBm");
      Serial.println("Gateway: " + WiFi.gatewayIP().toString());
      Serial.println("===========================================");
      
      // Success animation
      int16_t x, y;
      uint16_t w, h;
      for (int anim = 0; anim <= 20; anim++) {
        display.clearDisplay();
        drawCheckmark(64, 20, 16, anim);
        display.display();
        delay(20);
      }
      
      display.setTextSize(1);
      display.getTextBounds("WiFi Connected!", 0, 0, &x, &y, &w, &h);
      display.setCursor((128 - w) / 2, 40);
      display.println("WiFi Connected!");
      
      String ipStr = WiFi.localIP().toString();
      display.getTextBounds(ipStr.c_str(), 0, 0, &x, &y, &w, &h);
      display.setCursor((128 - w) / 2, 52);
      display.println(ipStr);
      
      display.display();
      
      beep(100);
      delay(1000);
      return;
    }
  }
  
  Serial.println("❌ WiFi Connection Failed After All Retries!");
  Serial.println("Final Status Code: " + String(WiFi.status()));
  Serial.println("===========================================");
  
  showErrorScreen("WiFi", "Failed!");
  delay(2000);
}

/* ================== SETUP ================== */
void setup() {
  Serial.begin(115200);
  delay(1000);
  
  Serial.println();
  Serial.println("===========================================");
  Serial.println("       RosettaMD Medical Recorder v1.0      ");
  Serial.println("===========================================");

  pinMode(STOP_BUTTON, INPUT_PULLUP);
  pinMode(BUZZER_PIN, OUTPUT);

  Wire.begin(OLED_SDA, OLED_SCL);
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);

  bootAnimation();

  SPI.begin();
  rfid.PCD_Init();
  Serial.println("✅ RFID initialized");

  sdSPI.begin(SD_SCK, SD_MISO, SD_MOSI, SD_CS);
  if (SD.begin(SD_CS, sdSPI)) {
    Serial.println("✅ SD Card initialized");
  } else {
    Serial.println("❌ SD Card initialization failed!");
  }

  i2s_config_t i2s_config = {
    .mode = (i2s_mode_t)(I2S_MODE_MASTER | I2S_MODE_RX),
    .sample_rate = SAMPLE_RATE,
    .bits_per_sample = I2S_BITS_PER_SAMPLE_32BIT,
    .channel_format = I2S_CHANNEL_FMT_RIGHT_LEFT,
    .communication_format = (i2s_comm_format_t)
      (I2S_COMM_FORMAT_I2S | I2S_COMM_FORMAT_I2S_MSB),
    .intr_alloc_flags = ESP_INTR_FLAG_LEVEL1,
    .dma_buf_count = 8,
    .dma_buf_len = 128
  };

  i2s_pin_config_t pin_config = {
    .bck_io_num = MIC_SCK,
    .ws_io_num = MIC_WS,
    .data_out_num = -1,
    .data_in_num = MIC_SD
  };

  i2s_driver_install(I2S_NUM_0, &i2s_config, 0, NULL);
  i2s_set_pin(I2S_NUM_0, &pin_config);
  Serial.println("✅ I2S Microphone initialized");

  connectToWiFi();
  
  Serial.println("💡 Ready! Waiting for RFID scan...");
  Serial.println("===========================================");
}

/* ================== LOOP ================== */
void loop() {
  if (currentState == READY) {
    showReadyScreen();
    
    if (!rfid.PICC_IsNewCardPresent()) return;
    if (!rfid.PICC_ReadCardSerial()) return;

    patientID = readRFID();
    sessionID = generateSessionID();

    if (!sendToBackend("START")) {
      Serial.println("❌ Cannot start recording - patient not found or error occurred");
      showErrorScreen("Invalid", "Card Not Linked");
      delay(2000);
      return;
    }

    startRecording();
    beep(150);
    currentState = RECORDING;
  }

  else if (currentState == RECORDING) {
    showRecordingScreen();
    recordAudioChunk();

    if (isButtonPressed()) {
      stopRecording();
      sendToBackend("STOP");

      beep(300);
      currentState = STOPPING;
    }
  }

  else if (currentState == STOPPING) {
    if (uploadAudioFile()) {
      showSuccessScreen();
    } else {
      showErrorScreen("Upload", "Failed!");
      delay(2000);
    }
    
    currentState = READY;
  }
}
