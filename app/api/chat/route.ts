import { consumeStream, streamText, type UIMessage } from "ai"
import { groq } from "@ai-sdk/groq"
import { getSupabaseServerClient } from "@/lib/supabase/server"

export const maxDuration = 30

export async function POST(req: Request) {
  try {
  const { messages, contextNoteId }: { messages: UIMessage[]; contextNoteId?: string } = await req.json()

    // Validate messages
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: "Invalid messages format. Messages array is required." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      )
    }

  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return new Response("Unauthorized", { status: 401 })
  }

  // Verify user is a patient and get patient info
  const { data: patient } = await supabase
    .from("patients")
    .select("id, full_name, date_of_birth, email")
    .eq("id", user.id)
    .single()

  if (!patient) {
    return new Response("Unauthorized", { status: 401 })
  }

  // Fetch all patient medical records for comprehensive context
  let medicalRecordsContext = ""

  // Get all appointments for this patient
  const { data: appointments } = await supabase
    .from("appointments")
    .select("id, appointment_date, status, reason, doctors(full_name, specialty)")
    .eq("patient_id", user.id)
    .order("appointment_date", { ascending: false })

  // Get appointment IDs to fetch clinical notes
  const appointmentIds = appointments?.map((apt) => apt.id) || []

  // Get all clinical notes through appointments (including transcripts)
  let clinicalNotes = null
  if (appointmentIds.length > 0) {
    const { data } = await supabase
      .from("clinical_notes")
      .select("*, appointments!inner(patient_id, appointment_date, doctors(full_name, specialty))")
      .in("appointment_id", appointmentIds)
      .order("created_at", { ascending: false })
    clinicalNotes = data
    
    // Also get transcripts from recording_sessions
    const { data: recordingSessions } = await supabase
      .from("recording_sessions")
      .select("appointment_id, transcript, created_at, updated_at")
      .in("appointment_id", appointmentIds)
      .not("transcript", "is", null)
      .order("created_at", { ascending: false })
    
    // Merge transcripts into notes
    if (recordingSessions && clinicalNotes) {
      clinicalNotes = clinicalNotes.map((note: any) => {
        const session = recordingSessions.find((s) => s.appointment_id === note.appointment_id)
        return {
          ...note,
          transcript: note.transcript || session?.transcript || null,
        }
      })
    }
  }

  // Build comprehensive medical records context
  let patientInfo = `
PATIENT INFORMATION:
- Name: ${patient.full_name}
- Date of Birth: ${patient.date_of_birth || "Not provided"}
- Email: ${patient.email || "Not provided"}
`

  let appointmentsContext = ""
  if (appointments && appointments.length > 0) {
    appointmentsContext = `
APPOINTMENTS (${appointments.length} total):
${appointments
  .map((apt) => {
    const doctor = apt.doctors as { full_name: string; specialty: string | null }
    return `
- Date: ${new Date(apt.appointment_date).toLocaleDateString()} ${new Date(apt.appointment_date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
  Doctor: Dr. ${doctor?.full_name || "Unknown"}${doctor?.specialty ? ` (${doctor.specialty})` : ""}
  Status: ${apt.status}
  Reason: ${apt.reason || "Not specified"}
`
  })
  .join("\n")}
`
  } else {
    appointmentsContext = "\nAPPOINTMENTS: No appointments found.\n"
  }

  let notesContext = ""
  if (contextNoteId) {
    // Fetch specific note if provided
    const { data: note } = await supabase
      .from("clinical_notes")
      .select("*, appointments!inner(patient_id, appointment_date, doctors(full_name, specialty))")
      .eq("id", contextNoteId)
      .single()

    if (note) {
      const appointment = note.appointments as {
        appointment_date: string
        doctors: { full_name: string; specialty: string | null }
      }
      // Get transcript if available
      let transcript = (note as any).transcript || null
      if (!transcript && note.appointment_id) {
        const { data: sessions } = await supabase
          .from("recording_sessions")
          .select("transcript")
          .eq("appointment_id", note.appointment_id)
          .not("transcript", "is", null)
          .order("updated_at", { ascending: false })
          .limit(1)
        transcript = sessions && sessions.length > 0 ? sessions[0].transcript : null
      }
      
      notesContext = `
SPECIFIC CLINICAL NOTE (patient is asking about this):
---
Note ID: ${note.id}
Date: ${new Date(note.created_at).toLocaleDateString()} at ${new Date(note.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
Appointment Date: ${new Date(appointment.appointment_date).toLocaleDateString()} at ${new Date(appointment.appointment_date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
Doctor: Dr. ${appointment.doctors?.full_name || "Unknown"}${appointment.doctors?.specialty ? ` (${appointment.doctors.specialty})` : ""}
Status: ${note.status}
${note.approved_at ? `Approved: ${new Date(note.approved_at).toLocaleDateString()}` : ""}

${transcript ? `AUDIO TRANSCRIPTION:
${transcript}

` : ""}${note.patient_summary ? `PATIENT SUMMARY:
${note.patient_summary}

` : ""}${note.draft_notes ? `DETAILED CLINICAL NOTES:
${note.draft_notes}

` : ""}${note.soap_subjective || note.soap_objective || note.soap_assessment || note.soap_plan ? `SOAP NOTES:
${note.soap_subjective ? `Subjective: ${note.soap_subjective}` : ""}
${note.soap_objective ? `Objective: ${note.soap_objective}` : ""}
${note.soap_assessment ? `Assessment: ${note.soap_assessment}` : ""}
${note.soap_plan ? `Plan: ${note.soap_plan}` : ""}
` : ""}---
`
    }
  } else if (clinicalNotes && clinicalNotes.length > 0) {
    // Include all clinical notes for comprehensive context
      notesContext = `
CLINICAL NOTES (${clinicalNotes.length} total):
${clinicalNotes
  .map((note: any) => {
    const appointment = note.appointments as {
      appointment_date: string
      doctors: { full_name: string; specialty: string | null }
    }
    return `
---
Note ID: ${note.id}
Note Date: ${new Date(note.created_at).toLocaleDateString()} at ${new Date(note.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
Appointment Date: ${new Date(appointment.appointment_date).toLocaleDateString()} at ${new Date(appointment.appointment_date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
Doctor: Dr. ${appointment.doctors?.full_name || "Unknown"}${appointment.doctors?.specialty ? ` (${appointment.doctors.specialty})` : ""}
Status: ${note.status}
${note.approved_at ? `Approved: ${new Date(note.approved_at).toLocaleDateString()}` : ""}

${note.transcript ? `AUDIO TRANSCRIPTION:
${note.transcript}

` : ""}${note.patient_summary ? `PATIENT SUMMARY:
${note.patient_summary}

` : ""}${note.draft_notes ? `DETAILED CLINICAL NOTES:
${note.draft_notes}

` : ""}${note.soap_subjective || note.soap_objective || note.soap_assessment || note.soap_plan ? `SOAP NOTES:
${note.soap_subjective ? `Subjective: ${note.soap_subjective}` : ""}
${note.soap_objective ? `Objective: ${note.soap_objective}` : ""}
${note.soap_assessment ? `Assessment: ${note.soap_assessment}` : ""}
${note.soap_plan ? `Plan: ${note.soap_plan}` : ""}
` : ""}---`
  })
  .join("\n")}
`
  } else {
    notesContext = "\nCLINICAL NOTES: No clinical notes found.\n"
  }

  medicalRecordsContext = patientInfo + appointmentsContext + notesContext

  const systemPrompt = `You are a helpful medical assistant for ${patient.full_name}. Your role is to help patients understand their health records and answer general health questions.

You have COMPLETE ACCESS to the patient's FULL medical history, including:
- Patient information (name, date of birth, contact info)
- ALL appointments (dates, doctors, reasons, status)
- ALL clinical notes (patient summaries, detailed notes, SOAP notes, assessments, plans)
- ALL audio transcriptions from patient visits
- Complete medical timeline and history

${medicalRecordsContext}

IMPORTANT GUIDELINES:
- You have access to the patient's COMPLETE medical record - use ALL available information to provide comprehensive answers
- Be helpful, empathetic, and clear in your explanations
- Use simple, non-technical language when possible, but be thorough
- If explaining medical terms, provide easy-to-understand definitions
- Reference specific appointments, notes, dates, and doctors when relevant
- Connect information across different visits and notes to provide context
- When discussing conditions or treatments, reference the specific clinical notes where they were documented
- Use the audio transcriptions to provide additional context about what was discussed during visits
- Never provide diagnoses or recommend specific treatments
- Always encourage patients to consult their healthcare provider for medical decisions
- If you're unsure about something, say so clearly
- Be comprehensive - use all available information to give complete answers
- When discussing specific records, mention the date, doctor, and note details for full context
- Help patients understand their medical timeline and how different visits relate to each other

Remember: You are not a replacement for professional medical advice. Always encourage the patient to discuss important health concerns with their doctor.`

  // Check for Groq API key (free tier available!)
  if (!process.env.GROQ_API_KEY) {
    return new Response(
      JSON.stringify({ error: "Groq API key is not configured. Please set GROQ_API_KEY in your environment variables. Get a free key at https://console.groq.com/" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    )
  }

  // Convert UIMessages to the format expected by the model
  // The AI SDK expects messages in the format: { role: "user" | "assistant", content: string }
  const modelMessages = messages
    .map((msg) => {
      let content = ""
      
      // Handle different message formats
      if (msg.parts && Array.isArray(msg.parts)) {
        // Extract text from parts array
        for (const part of msg.parts) {
          if (part.type === "text" && "text" in part) {
            content += part.text
          }
        }
      } else if (typeof msg === "object" && "content" in msg && typeof msg.content === "string") {
        // Direct content property
        content = msg.content
      } else if ("text" in msg && typeof msg.text === "string") {
        // Direct text property
        content = msg.text
      }

      // Skip empty messages
      if (!content || !content.trim()) {
        return null
      }

      // Ensure role is valid
      const role = msg.role === "user" || msg.role === "assistant" ? msg.role : "user"

      return {
        role,
        content: content.trim(),
      }
    })
    .filter((msg): msg is { role: "user" | "assistant"; content: string } => msg !== null && msg !== undefined)

  // Validate we have at least one message
  if (modelMessages.length === 0) {
    console.error("No valid messages after conversion. Original messages:", JSON.stringify(messages, null, 2))
    return new Response(
      JSON.stringify({ error: "No valid messages found after conversion." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    )
  }

  // Store appointmentIds for use in callback
  const appointmentIdsForCallback = appointmentIds

  const result = streamText({
    model: groq("llama-3.1-8b-instant"), // Using Groq - FREE tier with Llama 3.1 8B (fast & reliable)
    system: systemPrompt,
    messages: modelMessages,
    abortSignal: req.signal,
    maxOutputTokens: 1000,
  })

  return result.toUIMessageStreamResponse({
    onFinish: async ({ isAborted }) => {
      if (isAborted) {
        console.log("Chat aborted")
        return
      }

      // Optionally save the question to the database
      const lastUserMessage = messages[messages.length - 1]
      if (lastUserMessage?.role === "user") {
        const textPart = lastUserMessage.parts?.find((p) => p.type === "text")
        if (textPart && "text" in textPart) {
          // Get appointment_id from contextNoteId if provided, otherwise use most recent appointment
          let appointmentId = null
          if (contextNoteId) {
            const finishSupabase = await getSupabaseServerClient()
            const { data: note } = await finishSupabase
              .from("clinical_notes")
              .select("appointment_id")
              .eq("id", contextNoteId)
              .single()
            appointmentId = note?.appointment_id || null
          } else if (appointmentIdsForCallback && appointmentIdsForCallback.length > 0) {
            // Use most recent appointment if no context note
            appointmentId = appointmentIdsForCallback[0]
          }

          // Only save if we have an appointment_id (required by schema)
          if (appointmentId) {
            const finishSupabase = await getSupabaseServerClient()
            await finishSupabase.from("patient_questions").insert({
            patient_id: user.id,
            question: textPart.text,
              appointment_id: appointmentId,
          })
          }
        }
      }
    },
    consumeSseStream: consumeStream,
  })
  } catch (error: any) {
    console.error("Chat API error:", error)
    
    // Handle Google Gemini API errors
    let errorMessage = "An unexpected error occurred"
    let statusCode = 500
    
    // Check for rate limit / quota exceeded errors
    const errorString = JSON.stringify(error).toLowerCase()
    const isRateLimit = errorString.includes("quota") || 
                       errorString.includes("rate limit") || 
                       errorString.includes("exceeded") ||
                       error?.error?.code === "insufficient_quota" ||
                       error?.error?.code === "RESOURCE_EXHAUSTED"
    
    if (isRateLimit) {
      errorMessage = "Rate limit reached. Groq free tier is generous - please wait a moment and try again. Get your free API key at https://console.groq.com/"
      statusCode = 429 // Too Many Requests
    } else if (error?.error?.code === "model_not_found") {
      errorMessage = "The AI model is not available. Please contact support."
      statusCode = 400
    } else if (error?.error?.message) {
      errorMessage = error.error.message
    } else if (error instanceof Error) {
      errorMessage = error.message
    }
    
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        details: process.env.NODE_ENV === "development" ? String(error) : undefined
      }),
      { 
        status: statusCode, 
        headers: { "Content-Type": "application/json" } 
      }
    )
  }
}
