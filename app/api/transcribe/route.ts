import { NextResponse } from "next/server"
import { createClient } from "@deepgram/sdk"
import { getSupabaseServiceRoleClient } from "@/lib/supabase/server"
import { readFile } from "fs/promises"
import { join } from "path"
import { streamText } from "ai"
import { groq } from "@ai-sdk/groq"

// Deepgram types
type DeepgramResponse = {
  results?: {
    channels?: Array<{
      alternatives?: Array<{
        transcript?: string
      }>
    }>
  }
}

export const maxDuration = 180 // Transcription + AI generation can take longer

// Helper function to generate clinical notes from transcript using AI
async function generateNotesFromTranscript(
  transcript: string,
  patientId: string,
  appointmentId: string,
  noteId: string,
  supabase: ReturnType<typeof getSupabaseServiceRoleClient>
) {
  // Get patient information
  const { data: patient } = await supabase
    .from("patients")
    .select("id, full_name, date_of_birth, email")
    .eq("id", patientId)
    .single()

  if (!patient) {
    console.error("❌ Patient not found for AI note generation. Patient ID:", patientId)
    return
  }
  
  console.log("📋 Patient found:", patient.full_name)

  // Get appointment information
  const { data: appointment } = await supabase
    .from("appointments")
    .select("appointment_date, reason, doctor_id")
    .eq("id", appointmentId)
    .single()

  if (!appointment) {
    console.error("❌ Appointment not found for AI note generation. Appointment ID:", appointmentId)
    return
  }
  
  console.log("📅 Appointment found. Doctor ID:", appointment.doctor_id)

  // Get patient's medical history for context
  const { data: appointments } = await supabase
    .from("appointments")
    .select("id, appointment_date, reason")
    .eq("patient_id", patientId)
    .eq("doctor_id", appointment.doctor_id)
    .order("appointment_date", { ascending: false })
    .limit(5)

  const appointmentIds = appointments?.map((apt) => apt.id) || []

  let previousNotes = ""
  if (appointmentIds.length > 0) {
    const { data: notes } = await supabase
      .from("clinical_notes")
      .select("created_at, patient_summary, draft_notes, soap_assessment")
      .in("appointment_id", appointmentIds)
      .order("created_at", { ascending: false })
      .limit(3)

    if (notes && notes.length > 0) {
      previousNotes = `
Previous Clinical Notes:
${notes
  .map(
    (note) => `
- Date: ${new Date(note.created_at).toLocaleDateString()}
  Summary: ${note.patient_summary || note.draft_notes || "No summary"}
  Assessment: ${note.soap_assessment || "N/A"}
`
  )
  .join("\n")}
`
    }
  }

  const appointmentInfo = `
Appointment Date: ${new Date(appointment.appointment_date).toLocaleDateString()}
Reason: ${appointment.reason || "Not specified"}
`

  const systemPrompt = `You are an AI assistant helping a doctor create clinical notes from a transcribed audio recording of a patient visit. Your task is to generate well-structured, professional clinical documentation based on the transcript.

PATIENT INFORMATION:
- Name: ${patient.full_name}
- Date of Birth: ${patient.date_of_birth || "Not provided"}
- Email: ${patient.email || "Not provided"}

${appointmentInfo}

${previousNotes}

TRANSCRIBED AUDIO RECORDING:
${transcript}

INSTRUCTIONS:
1. Analyze the transcribed audio recording and extract all relevant clinical information
2. Generate comprehensive clinical notes in the following structure:
   - Patient Summary: A brief 2-3 sentence summary of the visit
   - Draft Notes: Detailed clinical notes covering the visit (3-5 paragraphs)
   - SOAP Format:
     * Subjective: Patient's reported symptoms, history, chief complaint
     * Objective: Physical examination findings, vital signs, test results mentioned
     * Assessment: Clinical diagnosis, differential diagnosis, clinical impression
     * Plan: Treatment plan, medications prescribed, follow-up instructions

3. Use professional medical terminology appropriately
4. Be thorough but concise
5. Extract all important information from the transcript
6. Structure the notes in a clear, organized manner
7. If information is missing from the transcript, indicate it clearly (e.g., "Not documented" or "Not assessed")

OUTPUT FORMAT:
Return a JSON object with the following structure:
{
  "patient_summary": "Brief summary here",
  "draft_notes": "Detailed notes here",
  "soap_subjective": "Subjective information here",
  "soap_objective": "Objective findings here",
  "soap_assessment": "Assessment/diagnosis here",
  "soap_plan": "Treatment plan here"
}

IMPORTANT: Return ONLY valid JSON, no additional text or markdown formatting.`

  // Check for Groq API key (free tier available!)
  if (!process.env.GROQ_API_KEY) {
    console.error("❌ Groq API key is not configured. Get a free key at https://console.groq.com/")
    return
  }
  
  console.log("🤖 Calling Groq AI (Llama 3.1) to generate notes from transcript...")

  const result = await streamText({
    model: groq("llama-3.1-8b-instant"), // Using Groq - FREE tier with Llama 3.1 8B (fast & reliable)
    system: systemPrompt,
    messages: [
      {
        role: "user",
        content: "Generate the clinical note based on the transcribed audio recording. Return only valid JSON.",
      },
    ],
    maxOutputTokens: 4000,
  })

  // Get the full response text
  let fullText = ""
  for await (const chunk of result.textStream) {
    fullText += chunk
  }

  // Parse JSON from the response (same logic as generate-note endpoint)
  let jsonText = fullText.trim()
  
  // Remove markdown code blocks if present
  if (jsonText.startsWith("```json")) {
    jsonText = jsonText.replace(/^```json\n?/, "").replace(/\n?```$/, "")
  } else if (jsonText.startsWith("```")) {
    jsonText = jsonText.replace(/^```\n?/, "").replace(/\n?```$/, "")
  }

  // Try to extract JSON object if there's extra text
  const jsonMatch = jsonText.match(/\{[\s\S]*\}/)
  if (jsonMatch) {
    jsonText = jsonMatch[0]
  }

  try {
    let parsed: any
    
    // Try to parse as-is first
    try {
      parsed = JSON.parse(jsonText)
    } catch (firstError) {
      // Fix common JSON issues
      const firstBrace = jsonText.indexOf("{")
      if (firstBrace > 0) {
        jsonText = jsonText.substring(firstBrace)
      }
      
      const lastBrace = jsonText.lastIndexOf("}")
      if (lastBrace > 0 && lastBrace < jsonText.length - 1) {
        jsonText = jsonText.substring(0, lastBrace + 1)
      }
      
      // Remove trailing commas
      jsonText = jsonText.replace(/,(\s*[}\]])/g, "$1")
      
      parsed = JSON.parse(jsonText)
    }
    
    // Validate the structure
    const generatedNote = {
      patient_summary: parsed.patient_summary || "",
      draft_notes: parsed.draft_notes || "",
      soap_subjective: parsed.soap_subjective || "",
      soap_objective: parsed.soap_objective || "",
      soap_assessment: parsed.soap_assessment || "",
      soap_plan: parsed.soap_plan || "",
    }

    // Update the clinical note with AI-generated content
    const { error: updateError } = await supabase
      .from("clinical_notes")
      .update({
        patient_summary: generatedNote.patient_summary || null,
        draft_notes: generatedNote.draft_notes || null,
        soap_subjective: generatedNote.soap_subjective || null,
        soap_objective: generatedNote.soap_objective || null,
        soap_assessment: generatedNote.soap_assessment || null,
        soap_plan: generatedNote.soap_plan || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", noteId)

    if (updateError) {
      console.error("❌ Error updating clinical note with AI-generated content:", updateError)
      console.error("Update error details:", JSON.stringify(updateError, null, 2))
    } else {
      console.log("✅ Successfully updated clinical note with AI-generated content")
      console.log("  - Patient Summary:", generatedNote.patient_summary ? "✓" : "✗")
      console.log("  - Draft Notes:", generatedNote.draft_notes ? "✓" : "✗")
      console.log("  - SOAP Subjective:", generatedNote.soap_subjective ? "✓" : "✗")
      console.log("  - SOAP Objective:", generatedNote.soap_objective ? "✓" : "✗")
      console.log("  - SOAP Assessment:", generatedNote.soap_assessment ? "✓" : "✗")
      console.log("  - SOAP Plan:", generatedNote.soap_plan ? "✓" : "✗")
    }
  } catch (parseError: any) {
    console.error("❌ Failed to parse AI response for note generation:", parseError)
    console.error("Parse error details:", parseError.message)
    console.error("Full text length:", fullText.length)
    console.error("Full text preview (first 500 chars):", fullText.substring(0, 500))
    // Fallback: try to extract fields manually using regex
    const extractField = (fieldName: string): string => {
      const regex = new RegExp(`"${fieldName}"\\s*:\\s*"([^"]*(?:\\\\.[^"]*)*)"`, "s")
      const match = fullText.match(regex)
      if (match && match[1]) {
        return match[1].replace(/\\"/g, '"').replace(/\\n/g, '\n')
      }
      const multilineRegex = new RegExp(`"${fieldName}"\\s*:\\s*"([\\s\\S]*?)"\\s*[,}]`, "s")
      const multilineMatch = fullText.match(multilineRegex)
      if (multilineMatch && multilineMatch[1]) {
        return multilineMatch[1].replace(/\\"/g, '"').replace(/\\n/g, '\n')
      }
      return ""
    }
    
    const fallbackNote = {
      patient_summary: extractField("patient_summary"),
      draft_notes: extractField("draft_notes"),
      soap_subjective: extractField("soap_subjective"),
      soap_objective: extractField("soap_objective"),
      soap_assessment: extractField("soap_assessment"),
      soap_plan: extractField("soap_plan"),
    }
    
    if (fallbackNote.patient_summary || fallbackNote.draft_notes) {
      // Update with fallback extraction
      await supabase
        .from("clinical_notes")
        .update({
          patient_summary: fallbackNote.patient_summary || null,
          draft_notes: fallbackNote.draft_notes || null,
          soap_subjective: fallbackNote.soap_subjective || null,
          soap_objective: fallbackNote.soap_objective || null,
          soap_assessment: fallbackNote.soap_assessment || null,
          soap_plan: fallbackNote.soap_plan || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", noteId)
    }
  }
}

export async function POST(request: Request) {
  try {
    const { sessionId, appointmentId } = await request.json()

    if (!sessionId) {
      return NextResponse.json({ error: "sessionId is required" }, { status: 400 })
    }

    const supabase = getSupabaseServiceRoleClient()

    // Get the recording session
    const { data: session, error: sessionError } = await supabase
      .from("recording_sessions")
      .select("*")
      .eq("session_id", sessionId)
      .single()

    if (sessionError || !session) {
      return NextResponse.json(
        { error: "Session not found", session_id: sessionId },
        { status: 404 }
      )
    }

    if (!session.audio_file_url) {
      return NextResponse.json(
        { error: "No audio file found for this session" },
        { status: 400 }
      )
    }

    // Update session status to transcribing
    await supabase
      .from("recording_sessions")
      .update({ status: "transcribing" })
      .eq("id", session.id)

    // Read the audio file
    const filePath = join(process.cwd(), "public", session.audio_file_url)
    let audioBuffer: Buffer

    try {
      audioBuffer = await readFile(filePath)
    } catch (fileError) {
      console.error("Error reading audio file:", fileError)
      await supabase
        .from("recording_sessions")
        .update({ status: "failed" })
        .eq("id", session.id)
      return NextResponse.json(
        { error: "Failed to read audio file" },
        { status: 500 }
      )
    }

    // Initialize Deepgram client
    const deepgramApiKey = process.env.DEEPGRAM_API_KEY
    if (!deepgramApiKey) {
      console.error("DEEPGRAM_API_KEY not set")
      await supabase
        .from("recording_sessions")
        .update({ status: "failed" })
        .eq("id", session.id)
      return NextResponse.json(
        { error: "Deepgram API key not configured" },
        { status: 500 }
      )
    }

    const deepgram = createClient(deepgramApiKey)

    // Transcribe the audio
    let transcript = ""
    try {
      const { result, error } = await deepgram.listen.prerecorded.transcribeFile(
        audioBuffer,
        {
          model: "nova-2",
          language: "en-US",
          smart_format: true,
          punctuate: true,
          paragraphs: true,
        }
      )

      if (error) {
        console.error("Deepgram transcription error:", error)
        await supabase
          .from("recording_sessions")
          .update({ status: "failed" })
          .eq("id", session.id)
        return NextResponse.json(
          { error: "Transcription failed", details: (error as any)?.message || "Unknown error" },
          { status: 500 }
        )
      }

      // Extract transcript from Deepgram response
      const response = result as DeepgramResponse
      if (response?.results?.channels?.[0]?.alternatives?.[0]?.transcript) {
        transcript = response.results.channels[0].alternatives[0].transcript
      } else {
        transcript = "No transcript available"
      }
    } catch (transcribeError: any) {
      console.error("Error during transcription:", transcribeError)
      await supabase
        .from("recording_sessions")
        .update({ status: "failed" })
        .eq("id", session.id)
      return NextResponse.json(
        { error: "Transcription error", details: transcribeError.message },
        { status: 500 }
      )
    }

    // Update session with transcript
    const { error: updateSessionError } = await supabase
      .from("recording_sessions")
      .update({
        transcript: transcript,
        status: "completed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", session.id)

    if (updateSessionError) {
      console.error("Error updating session with transcript:", updateSessionError)
    }

    // If appointmentId wasn't provided, try to get it from the session
    let finalAppointmentId = appointmentId
    if (!finalAppointmentId && session.appointment_id) {
      finalAppointmentId = session.appointment_id
      console.log("📋 Using appointmentId from session:", finalAppointmentId)
    }

    // Always create a new clinical note for each transcription
    if (finalAppointmentId) {
      // Get appointment details to ensure it exists
      const { data: appointment } = await supabase
        .from("appointments")
        .select("id, doctor_id, patient_id")
        .eq("id", finalAppointmentId)
        .single()

      if (appointment) {
        // Create a NEW clinical note with the transcript
        // Each transcription gets its own note
        const { data: newNote, error: noteError } = await supabase
          .from("clinical_notes")
          .insert({
            appointment_id: finalAppointmentId,
            transcript: transcript,
            status: "draft",
            patient_summary: `Audio recording transcribed on ${new Date().toLocaleDateString()}`,
          })
          .select("id")
          .single()

        if (noteError) {
          console.error("Error creating clinical note:", noteError)
          // Don't fail the transcription, just log the error
        } else {
          console.log("✅ Created new clinical note with transcript:", newNote.id)
          
          // Automatically generate AI notes from the transcript
          console.log("🤖 Starting AI note generation for transcript...")
          console.log("  - Note ID:", newNote.id)
          console.log("  - Patient ID:", appointment.patient_id)
          console.log("  - Appointment ID:", finalAppointmentId)
          console.log("  - Transcript length:", transcript.length)
          
          try {
            await generateNotesFromTranscript(transcript, appointment.patient_id, finalAppointmentId, newNote.id, supabase)
            console.log("✅ AI note generation completed for note:", newNote.id)
          } catch (aiError: any) {
            console.error("❌ Error generating AI notes from transcript:", aiError)
            console.error("Error details:", aiError.message)
            console.error("Error stack:", aiError.stack)
            // Don't fail the transcription if AI generation fails
          }
        }
      } else {
        console.error("Appointment not found for appointmentId:", finalAppointmentId)
      }
    } else {
      console.log("No appointmentId provided, transcript saved to recording_session only")
    }

    return NextResponse.json({
      success: true,
      transcript: transcript,
      session_id: session.id,
      message: "Transcription completed successfully",
    })
  } catch (error: any) {
    console.error("Transcription API error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || "An unexpected error occurred during transcription",
      },
      { status: 500 }
    )
  }
}
