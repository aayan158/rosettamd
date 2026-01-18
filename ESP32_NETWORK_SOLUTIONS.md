# ESP32 Network Solutions - Guest WiFi Workaround

## Solution 1: Mobile Hotspot (Recommended) ✅

This is the easiest solution! Use your phone's mobile hotspot.

### Setup Steps:

1. **Enable Mobile Hotspot on Your Phone:**
   - iPhone: Settings → Personal Hotspot → Turn on
   - Android: Settings → Network & Internet → Hotspot & Tethering → WiFi Hotspot
   - Note the WiFi name (SSID) and password

2. **Connect Your Computer to Phone's Hotspot:**
   - Connect your computer to the phone's WiFi network
   - Your computer now has internet via mobile data

3. **Update ESP32 Code to Connect to Phone's Hotspot:**
   ```cpp
   // Replace these with your phone's hotspot details
   const char* WIFI_SSID = "YourPhone-Hotspot";        // Your phone's hotspot name
   const char* WIFI_PASSWORD = "your-hotspot-password"; // Your phone's hotspot password
   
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

4. **Find Your Computer's IP on the Hotspot:**
   - Check Next.js terminal for "Network" IP
   - Or run: `ifconfig | grep "inet " | grep -v 127.0.0.1`
   - Look for IP like `172.20.10.x` (common for iPhone hotspots) or `192.168.43.x` (Android)

5. **Update ESP32 URLs:**
   ```cpp
   const char* BACKEND_URL = "http://YOUR_COMPUTER_IP:3000/api/session";
   const char* UPLOAD_URL = "http://YOUR_COMPUTER_IP:3000/api/upload";
   ```

**Benefits:**
- ✅ Both devices have internet (via mobile data)
- ✅ Next.js can reach Supabase
- ✅ ESP32 can reach Next.js server
- ✅ No network restrictions
- ✅ Works anywhere

**Note:** Uses mobile data, so be mindful of data usage.

---

## Solution 2: Keep ESP32 as AP + Internet Sharing (macOS)

If you want to keep the ESP32 creating its own WiFi AP:

### Setup:

1. **Connect Computer to ESP32's WiFi AP** ("WingNote")

2. **Enable Internet Sharing on Mac:**
   - System Settings → General → Sharing
   - Enable **Internet Sharing**
   - Share from: **Wi-Fi** (your main internet connection)
   - To computers using: **Wi-Fi** (or create a bridge)

3. **Configure Network Bridge:**
   - This allows the ESP32's network to access the internet through your Mac
   - More complex setup, may require network configuration

**Note:** This is more complicated and may not work reliably. Mobile hotspot is easier.

---

## Solution 3: Portable WiFi Router

Use a portable WiFi router (like a travel router):

1. Connect router to guest WiFi (or use mobile hotspot)
2. Both ESP32 and computer connect to router's WiFi
3. Router provides internet to both devices

**Benefits:**
- ✅ Works with guest WiFi
- ✅ Both devices have internet
- ✅ More reliable than software solutions

---

## Solution 4: USB Tethering + WiFi Bridge

If mobile hotspot doesn't work:

1. **USB Tether Phone to Computer:**
   - Connect phone via USB
   - Enable USB tethering on phone
   - Computer gets internet via USB

2. **Share Internet to ESP32's Network:**
   - Use internet sharing on Mac
   - Share USB connection to WiFi

**More complex, but works if hotspot WiFi has issues.**

---

## Solution 5: Local-Only Mode (No Internet)

If you absolutely can't get internet, you can make the app work offline:

### Modify Next.js to work without Supabase temporarily:

1. **Mock the database calls** for testing
2. **Store data locally** (filesystem, local storage)
3. **Sync to Supabase later** when internet is available

**Not ideal, but works for testing ESP32 → Next.js communication.**

---

## Recommended: Mobile Hotspot Setup

### Complete ESP32 Code Changes:

```cpp
/* ================== WIFI ================== */
// Your phone's hotspot credentials
const char* WIFI_SSID = "YourPhone-Hotspot";
const char* WIFI_PASSWORD = "your-password";

// Your computer's IP on the hotspot network
// Find this from Next.js terminal or ifconfig
const char* BACKEND_URL = "http://172.20.10.2:3000/api/session";  // Example iPhone hotspot IP
const char* UPLOAD_URL = "http://172.20.10.2:3000/api/upload";

// Remove these old AP settings:
// const char* AP_SSID = "WingNote";
// const char* AP_PASS = "12345678";
```

```cpp
void setup() {
  // ... other setup code ...
  
  // Replace WiFi.softAP() with:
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
  
  // Remove: WiFi.softAP(AP_SSID, AP_PASS);
  
  showCenteredText("Ready", "Scan Card");
}
```

```cpp
void loop() {
  // Remove this check (no longer needed):
  // if (WiFi.softAPgetStationNum() == 0) return;
  
  // Rest of your code stays the same...
}
```

### Finding IP Addresses:

**Computer's IP on Hotspot:**
- Check Next.js terminal: `Network: http://172.20.10.2:3000`
- Or run: `ifconfig | grep "inet " | grep -v 127.0.0.1`

**ESP32's IP (for debugging):**
- Check Serial Monitor after WiFi connects
- Will show: `Connected! IP address: 172.20.10.3` (example)

---

## Testing Checklist

1. ✅ Phone hotspot enabled
2. ✅ Computer connected to hotspot
3. ✅ Computer has internet (test by opening a website)
4. ✅ Next.js server running (`npm run dev`)
5. ✅ Note computer's IP from Next.js terminal
6. ✅ ESP32 code updated with hotspot credentials
7. ✅ ESP32 code updated with computer's IP
8. ✅ ESP32 flashed and connected to hotspot
9. ✅ Test RFID scan → Should work!

---

## Troubleshooting

**ESP32 can't connect to hotspot:**
- Check SSID and password are correct
- Make sure hotspot is enabled and visible
- Check phone isn't in power-saving mode
- Try restarting hotspot

**Computer can't reach ESP32:**
- Verify both are on same network (hotspot)
- Check firewall isn't blocking connections
- Verify IP addresses are correct

**Next.js still can't reach Supabase:**
- Verify computer has internet (open a website)
- Check mobile data is working on phone
- Verify Supabase URL is correct in `.env.local`

---

## Quick Start: Mobile Hotspot

**Fastest way to get working:**

1. Enable phone hotspot
2. Connect computer to hotspot
3. Run `npm run dev` → Note the IP address
4. Update ESP32 with hotspot SSID/password
5. Update ESP32 URLs with computer's IP
6. Flash ESP32
7. Test! ✅

This should work immediately and give you full internet access for both devices.
