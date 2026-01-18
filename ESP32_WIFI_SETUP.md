# ESP32 WiFi Setup - Fixing Internet Connection Issue

## The Problem

When your computer connects to the ESP32's WiFi Access Point ("WingNote"), it loses internet connectivity. This means:
- ❌ Next.js can't reach Supabase (database)
- ❌ The app shows connection errors
- ✅ ESP32 can still reach your Next.js server (local network)

## Solution 1: ESP32 Connects to Your WiFi (Recommended)

Instead of the ESP32 creating its own WiFi AP, have it connect to your existing WiFi network.

### Update ESP32 Code:

**Change from:**
```cpp
WiFi.mode(WIFI_AP);
WiFi.softAP(AP_SSID, AP_PASS);
```

**To:**
```cpp
// Your WiFi credentials
const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

WiFi.mode(WIFI_STA);
WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

Serial.print("Connecting to WiFi");
while (WiFi.status() != WL_CONNECTED) {
  delay(500);
  Serial.print(".");
}
Serial.println();
Serial.print("Connected! IP address: ");
Serial.println(WiFi.localIP());
```

**Update URLs to use your computer's IP:**
```cpp
// Find your computer's IP on your WiFi network
// Then use that IP in the URLs
const char* BACKEND_URL = "http://YOUR_COMPUTER_IP:3000/api/session";
const char* UPLOAD_URL = "http://YOUR_COMPUTER_IP:3000/api/upload";
```

**Benefits:**
- ✅ Both ESP32 and computer have internet access
- ✅ Next.js can reach Supabase
- ✅ ESP32 can reach Next.js server
- ✅ No network switching needed

---

## Solution 2: Internet Sharing (macOS)

If you want to keep the ESP32 as an AP, set up internet sharing on your Mac:

1. **System Settings** → **General** → **Sharing**
2. Enable **Internet Sharing**
3. Share from: **Wi-Fi** (or Ethernet)
4. To computers using: **Wi-Fi** (or create a bridge)

**Note:** This is more complex and may not work well with the ESP32 AP.

---

## Solution 3: Use Both Networks (Advanced)

Keep your computer on your main WiFi for internet, and connect ESP32 to the same network:

1. ESP32 connects to your WiFi (not creating AP)
2. Computer stays on your WiFi
3. Both devices on same network can communicate
4. Both have internet access

---

## Quick Fix for Testing

**For now, to test the ESP32 connection:**

1. **Temporarily disconnect from ESP32's WiFi**
2. **Connect back to your main WiFi** (with internet)
3. **Find your computer's IP** on that network
4. **Update ESP32 to connect to your WiFi** (Solution 1)
5. **Update ESP32 URLs** to use your computer's IP

This way:
- ESP32 is on your WiFi network
- Computer is on your WiFi network  
- Both can reach each other
- Both have internet access

---

## Finding Your Computer's IP on Your WiFi

**On macOS:**
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
```

Look for an IP like `192.168.1.x` or `10.0.0.x` (your local network IP)

**Then update ESP32:**
```cpp
const char* BACKEND_URL = "http://192.168.1.XXX:3000/api/session";
const char* UPLOAD_URL = "http://192.168.1.XXX:3000/api/upload";
```

Replace `XXX` with your actual IP address.

---

## Recommended Setup

**Best approach for production:**

1. ESP32 connects to your WiFi network (not creating AP)
2. ESP32 gets an IP from your router (e.g., `192.168.1.100`)
3. Your computer runs Next.js on your WiFi network
4. ESP32 connects to your computer's IP on the same network
5. Both devices have internet access
6. Everything works! ✅

This is the standard IoT setup and works reliably.
