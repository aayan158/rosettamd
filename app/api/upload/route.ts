import { NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase/server"
import { writeFile, mkdir } from "fs/promises"
import { join } from "path"
import { existsSync } from "fs"

export const maxDuration = 60 // Audio uploads can take longer

export async function POST(request: Request) {
  try {
    const sessionId = request.headers.get("X-Session-ID")
    const patientRfid = request.headers.get("X-Patient-ID")
    const contentType = request.headers.get("Content-Type")
    const contentLength = request.headers.get("Content-Length")

    console.log("📤 Upload request received:")
    console.log(`  - Session ID: ${sessionId}`)
    console.log(`  - Patient RFID: ${patientRfid}`)
    console.log(`  - Content-Type: ${contentType}`)
    console.log(`  - Content-Length: ${contentLength ? `${(parseInt(contentLength) / 1024 / 1024).toFixed(2)} MB` : "unknown"}`)

    if (!sessionId) {
      return NextResponse.json({ error: "X-Session-ID header is required" }, { status: 400 })
    }

    if (!patientRfid) {
      return NextResponse.json({ error: "X-Patient-ID header is required" }, { status: 400 })
    }

    const supabase = await getSupabaseServerClient()

    // Find the session
    const { data: session, error: sessionError } = await supabase
      .from("recording_sessions")
      .select("*, patients(id, full_name)")
      .eq("session_id", sessionId)
      .single()

    if (sessionError || !session) {
      return NextResponse.json(
        { error: "Session not found", session_id: sessionId },
        { status: 404 }
      )
    }

    // Verify RFID matches
    if (session.rfid_uid.toUpperCase() !== patientRfid.toUpperCase()) {
      return NextResponse.json(
        { error: "RFID mismatch. Session RFID does not match provided RFID" },
        { status: 400 }
      )
    }

    // Get the audio file from request body
    // Read as stream to handle large files (bypasses Next.js 10MB body size limit)
    console.log("📥 Reading audio file from request body...")
    const chunks: Uint8Array[] = []
    const reader = request.body?.getReader()
    
    if (!reader) {
      return NextResponse.json({ error: "No request body or body already consumed" }, { status: 400 })
    }
    
    let totalBytes = 0
    let done = false
    
    while (!done) {
      const { value, done: readerDone } = await reader.read()
      done = readerDone
      if (value) {
        chunks.push(value)
        totalBytes += value.length
        if (totalBytes % (5 * 1024 * 1024) === 0) { // Log every 5MB
          console.log(`📥 Received ${(totalBytes / 1024 / 1024).toFixed(2)} MB so far...`)
        }
      }
    }
    
    console.log(`✅ Finished reading ${(totalBytes / 1024 / 1024).toFixed(2)} MB total`)
    
    // Combine all chunks into a single buffer
    const buffer = Buffer.concat(chunks.map(chunk => Buffer.from(chunk)), totalBytes)
    
    if (buffer.length === 0) {
      return NextResponse.json({ error: "Empty audio file received" }, { status: 400 })
    }
    
    console.log(`📊 Audio file size: ${(buffer.length / 1024 / 1024).toFixed(2)} MB`)

    // Calculate audio duration (rough estimate: WAV file size / (sample_rate * channels * bits_per_sample / 8))
    // For 16kHz, mono, 16-bit: duration = (file_size - 44 header) / (16000 * 1 * 2)
    const wavHeaderSize = 44
    const sampleRate = 16000
    const channels = 1
    const bitsPerSample = 16
    const dataSize = buffer.length - wavHeaderSize
    const durationSeconds = Math.round(dataSize / (sampleRate * channels * (bitsPerSample / 8)))

    // Save file locally (for now - we'll use Supabase Storage later)
    const uploadsDir = join(process.cwd(), "public", "recordings")
    
    // Create directory if it doesn't exist
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true })
    }

    const filename = `${sessionId}.wav`
    const filePath = join(uploadsDir, filename)
    
    console.log(`💾 Saving audio file to: ${filePath}`)
    await writeFile(filePath, buffer)
    
    // Verify file was saved correctly
    const { statSync } = await import("fs")
    const fileStats = statSync(filePath)
    console.log(`✅ File saved successfully. Size: ${(fileStats.size / 1024 / 1024).toFixed(2)} MB`)
    
    if (fileStats.size !== buffer.length) {
      console.error(`⚠️ WARNING: File size mismatch! Buffer: ${buffer.length}, File: ${fileStats.size}`)
    }

    // File URL (relative to public directory)
    const fileUrl = `/recordings/${filename}`

    // Update session with file URL and duration
    const { error: updateError } = await supabase
      .from("recording_sessions")
      .update({
        audio_file_url: fileUrl,
        audio_duration_seconds: durationSeconds,
        status: "completed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", session.id)

    if (updateError) {
      console.error("Error updating session:", updateError)
      return NextResponse.json(
        { error: "Failed to update session", details: updateError.message },
        { status: 500 }
      )
    }

    // Update or create appointment with audio recording
    let finalAppointmentId = session.appointment_id
    
    if (session.appointment_id) {
      // Update existing appointment
      const { error: appointmentUpdateError } = await supabase
        .from("appointments")
        .update({
          audio_recording_url: fileUrl,
          audio_duration_seconds: durationSeconds,
          status: "recording_complete",
          updated_at: new Date().toISOString(),
        })
        .eq("id", session.appointment_id)

      if (appointmentUpdateError) {
        console.error("Error updating appointment:", appointmentUpdateError)
        // Don't fail the upload, just log the error
      }
    } else {
      // Create a new appointment if one doesn't exist
      // Get the most recent doctor who has appointments with this patient
      const { data: recentAppointments } = await supabase
        .from("appointments")
        .select("doctor_id")
        .eq("patient_id", session.patient_id)
        .order("appointment_date", { ascending: false })
        .limit(1)

      const recentAppointment = recentAppointments && recentAppointments.length > 0 ? recentAppointments[0] : null

      if (recentAppointment?.doctor_id) {
        const { data: newAppointments, error: createAppointmentError } = await supabase
          .from("appointments")
          .insert({
            doctor_id: recentAppointment.doctor_id,
            patient_id: session.patient_id,
            appointment_date: new Date().toISOString(),
            status: "recording_complete",
            audio_recording_url: fileUrl,
            audio_duration_seconds: durationSeconds,
          })
          .select()

        const newAppointment = newAppointments && newAppointments.length > 0 ? newAppointments[0] : null

        if (newAppointment && !createAppointmentError) {
          // Update session with new appointment ID
          await supabase
            .from("recording_sessions")
            .update({ appointment_id: newAppointment.id })
            .eq("id", session.id)
          
          // Use the new appointment ID for transcription
          finalAppointmentId = newAppointment.id
          console.log("✅ Created new appointment:", finalAppointmentId)
        }
      }
    }

    // Trigger transcription asynchronously (don't wait for it)
    console.log("🎙️ Triggering transcription with appointmentId:", finalAppointmentId)
    const transcriptionUrl = new URL("/api/transcribe", request.url).toString()
    fetch(transcriptionUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: session.session_id,
        appointmentId: finalAppointmentId, // Use the final appointment ID (either existing or newly created)
      }),
    }).catch((err) => {
      console.error("Failed to trigger transcription:", err)
      // Don't fail the upload if transcription trigger fails
    })

    return NextResponse.json({
      success: true,
      file_url: fileUrl,
      session_id: session.id,
      session_id_text: session.session_id,
      duration_seconds: durationSeconds,
      message: "Audio file uploaded successfully. Transcription in progress...",
    })
  } catch (error: any) {
    console.error("Upload API error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || "An unexpected error occurred during upload",
      },
      { status: 500 }
    )
  }
}
