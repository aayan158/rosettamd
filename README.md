# RosettaMD - Clinical Documentation Platform

A modern healthcare platform that streamlines clinical documentation, patient management, and medical record keeping for doctors and patients.

## Features

### For Doctors
- **Patient Management**: View and manage patient records, appointments, and clinical notes
- **Clinical Notes**: Create, edit, and organize SOAP (Subjective, Objective, Assessment, Plan) notes
- **AI-Powered Documentation**: Generate clinical notes automatically from visit details
- **RFID Integration**: Link RFID cards to patients for quick check-in
- **Audio Transcription**: Automatically transcribe audio recordings and generate notes
- **Note Approval Workflow**: Review and approve notes before patients can view them

### For Patients
- **Medical Records**: View approved clinical notes and medical history
- **Appointments**: Track upcoming and past appointments
- **AI Assistant**: Ask questions about your health records and get AI-powered responses
- **Secure Access**: View only approved notes and records

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **AI/ML**: 
  - Groq (for AI chat and note generation)
  - Deepgram (for audio transcription)
- **UI**: React, TypeScript, Tailwind CSS, Radix UI
- **Hardware Integration**: ESP32 for RFID and audio recording

## Getting Started

### Prerequisites

- Node.js 18+ and npm/pnpm
- Supabase account and project
- Deepgram API key
- Groq API key

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd cruz26-real
```

2. Install dependencies:
```bash
npm install
# or
pnpm install
```

3. Set up environment variables:
Create a `.env.local` file with:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
DEEPGRAM_API_KEY=your_deepgram_api_key
GROQ_API_KEY=your_groq_api_key
```

4. Set up the database:
Run the SQL scripts in the `scripts/` directory in order:
- `001_create_tables.sql`
- `002_seed_data.sql`
- `003_create_triggers.sql`
- ... (and so on)

5. Run the development server:
```bash
npm run dev
# or
pnpm dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
├── app/                    # Next.js app router pages
│   ├── api/               # API routes
│   ├── auth/              # Authentication pages
│   ├── doctor/            # Doctor portal pages
│   └── patient/           # Patient portal pages
├── components/             # React components
│   ├── doctor/            # Doctor-specific components
│   ├── patient/          # Patient-specific components
│   └── ui/               # Reusable UI components
├── lib/                   # Utility functions and clients
│   └── supabase/         # Supabase client setup
├── scripts/               # Database migration scripts
└── public/                # Static assets
```

## Key Features

### RFID Integration
- Link RFID cards to patients for quick check-in
- ESP32 hardware integration for RFID scanning and audio recording

### Audio Transcription
- Record audio during patient visits
- Automatic transcription using Deepgram
- AI-powered note generation from transcriptions

### AI Assistant
- Patient-facing AI assistant with access to medical records
- Doctor-facing AI note generation tool
- Context-aware responses based on patient history

### Clinical Notes
- SOAP note format (Subjective, Objective, Assessment, Plan)
- Draft and approved note workflow
- Edit and delete capabilities for doctors

## License

[Add your license here]

## Contributing

[Add contribution guidelines if applicable]
