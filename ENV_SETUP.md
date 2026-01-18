# Environment Variable Setup

## Required: Add Service Role Key

The ESP32 API endpoints need to bypass RLS (Row Level Security) to look up patients by RFID. Add this to your `.env.local` file:

```bash
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

## How to Get Your Service Role Key

1. Go to your Supabase Dashboard
2. Navigate to **Settings** → **API**
3. Find **Service Role Key** (under "Project API keys")
4. Copy the key (it starts with `eyJ...`)
5. Add it to `.env.local`:

```bash
# Add this line to .env.local
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## ⚠️ Security Warning

**NEVER commit the service role key to git!** It has full database access and bypasses all RLS policies.

- ✅ It's already in `.gitignore`
- ✅ Only use it in server-side API routes
- ✅ Never expose it to the client

## After Adding

1. Restart your Next.js dev server (`npm run dev`)
2. The ESP32 should now be able to look up patients by RFID
