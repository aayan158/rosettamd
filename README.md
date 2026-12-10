<div align="center">

# 🩺 RosettaMD

**Tap a wristband, talk to your patient, and get a SOAP note. Patients get records they can read and ask questions about.**

🏆 **Best Use of Autodesk at [CruzHacks 2026](https://devpost.com/software/rosettamd)**

[Devpost](https://devpost.com/software/rosettamd) · [How it works](#how-it-works) · [Run it locally](#getting-started)

</div>

---

## The problem

Doctors spend a large share of every visit typing instead of looking at the patient. Patients leave with notes full of jargon they can't decode. RosettaMD translates in both directions: conversation into clinical documentation for the doctor, and clinical documentation into plain language for the patient.

## What it does

| For doctors | For patients |
| --- | --- |
| **Hands-free capture.** Tap the patient's RFID wristband on the bedside device to start recording and press its button to stop. | **Readable records.** See every approved visit note with a plain-language summary. |
| **Automatic SOAP notes.** The audio is transcribed and turned into a draft note with Subjective, Objective, Assessment and Plan sections. | **Ask about your care.** A chat assistant that answers questions using *your* approved records as context. |
| **Review before release.** Drafts stay private until the doctor edits and approves them. | **Appointments.** Track upcoming and past visits. |
| **Manual AI notes.** Type shorthand visit details and get a structured note back. | **Privacy by default.** Patients only ever see notes their doctor approved. |
| **Patient and RFID management.** Register patients and link wristbands from the dashboard. | |

## How it works

```
 ┌──────────────────────┐   1. tap wristband   ┌──────────────────────────────┐
 │  ESP32 bedside unit  │ ───────────────────▶ │ POST /api/session  {START}   │
 │  RFID reader + mic   │                      │  → RFID → patient lookup     │
 │  OLED + SD card      │   2. press stop      │  → recording_sessions row    │
 │                      │ ───────────────────▶ │ POST /api/session  {STOP}    │
 │                      │   3. stream .wav     │                              │
 └──────────────────────┘ ───────────────────▶ │ POST /api/upload             │
                                               └──────────────┬───────────────┘
                                                              │ triggers
                                               ┌──────────────▼───────────────┐
                                               │ /api/transcribe              │
                                               │  Deepgram Nova-2 → transcript│
                                               │  Llama 3.1 (Groq) → SOAP note│
                                               └──────────────┬───────────────┘
                                                              │ draft note
                         ┌────────────────────────────────────▼──────┐
                         │ Doctor portal: review, edit, approve       │
                         └────────────────────────────────────┬──────┘
                                                              │ approved
                         ┌────────────────────────────────────▼──────┐
                         │ Patient portal: records + AI Q&A (/api/chat)│
                         └───────────────────────────────────────────┘
```

Access control is enforced in the database with Supabase Row Level Security. Doctors see only their own patients, and patients see only their own *approved* notes.

### Hardware

The bedside unit is an **ESP32** with an **MFRC522 RFID reader**, an **I2S microphone** (16 kHz), a **microSD card** for buffering audio, a **128×64 OLED** showing status, a live waveform and upload progress, a **stop button** and a **buzzer**. Firmware lives in [`firmware/rosettamd/`](firmware/rosettamd/).

Flow: tap a wristband → the device opens a session and records a WAV to the SD card → press stop → it uploads the file to the server.

It talks to the web app over plain HTTP:

| Endpoint | Sent by | Purpose |
| --- | --- | --- |
| `POST /api/session` | ESP32 | `{ "event": "START" \| "STOP", "session": "<id>", "patient": "<RFID UID>" }` |
| `POST /api/upload` | ESP32 | Raw audio body with `X-Session-ID` and `X-Patient-ID` headers; kicks off transcription |
| `GET /api/rfid/lookup?rfid=` | Dashboard | Find the patient linked to a card |
| `POST /api/rfid/link` | Dashboard | Link a card to a patient (doctors only) |

### Designed in Autodesk Fusion 360

The physical product was modeled end to end in **Autodesk Fusion 360**: the 3D-printed enclosure and the internal structure that holds the ESP32, RFID reader, microphone, OLED, SD card, button and buzzer in place. The parts were then 3D printed and assembled into the bedside unit. This hardware design won RosettaMD **Best Use of Autodesk** at CruzHacks 2026.

## Tech stack

- **App:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui + Radix
- **Backend:** Supabase (Postgres, Auth, Row Level Security)
- **AI:** Deepgram Nova-2 (speech-to-text), Llama 3.1 8B on Groq via the Vercel AI SDK (note generation and patient chat)
- **Hardware:** ESP32 (Arduino), MFRC522 RFID, I2S mic, microSD, SSD1306 OLED
- **CAD:** Autodesk Fusion 360, 3D-printed enclosure

## Getting started

### Prerequisites

- Node.js 20+
- A [Supabase](https://supabase.com) project
- API keys for [Deepgram](https://deepgram.com) and [Groq](https://groq.com)

### Setup

```bash
git clone <repo-url> rosettamd
cd rosettamd
npm install
cp .env.example .env.local   # then fill in your keys
```

**Database:** in the Supabase SQL editor, run every file in [`database/migrations/`](database/migrations/) in numeric order (`001` → `014`). `002_seed_data.sql` adds sample data.

**Run:**

```bash
npm run dev
```

Open [http://localhost:3001](http://localhost:3001), sign up as a doctor, add a patient, and link a wristband from **Patients → RFID**.

### Flashing the device

1. Open [`firmware/rosettamd/rosettamd.ino`](firmware/rosettamd/rosettamd.ino) in the Arduino IDE with the ESP32 board package installed.
2. Install the libraries **MFRC522**, **Adafruit GFX** and **Adafruit SSD1306**.
3. Set `WIFI_SSID`, `WIFI_PASSWORD`, and `SERVER_HOST` (the LAN IP of the machine running Next.js).
4. Run `npm run dev`. It listens on port 3001 on all network interfaces, so the device can reach it over Wi-Fi.

Pin assignments are at the top of the sketch.

## Project structure

```
app/
├── api/
│   ├── session/        # ESP32 START/STOP recording events
│   ├── upload/         # ESP32 audio upload
│   ├── transcribe/     # Deepgram → Groq → draft SOAP note
│   ├── rfid/           # link / lookup wristbands
│   ├── doctor/         # AI note generation, approve/delete notes
│   └── chat/           # patient AI assistant
├── auth/               # login, signup, Supabase callback
├── doctor/             # doctor portal (patients, appointments, notes)
└── patient/            # patient portal (records, appointments, ask)
components/
├── doctor/  patient/   # portal-specific client components
└── ui/                 # shadcn/ui primitives
lib/supabase/           # browser, server and service-role clients
firmware/rosettamd/     # ESP32 Arduino sketch for the bedside unit
database/migrations/    # ordered SQL schema + RLS policies
proxy.ts                # auth session refresh + route protection
public/recordings/      # uploaded audio (git-ignored)
```

## Built at CruzHacks 2026

RosettaMD was built at CruzHacks 2026 at UC Santa Cruz and won **Best Use of Autodesk**.

> ⚠️ This is a hackathon prototype, not a medical device. It has not been evaluated for HIPAA compliance and should not be used with real patient data.
