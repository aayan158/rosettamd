import { consumeStream, streamText, type UIMessage } from "ai"
import { google } from "@ai-sdk/google"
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

  // Get all clinical notes through appointments
  let clinicalNotes = null
  if (appointmentIds.length > 0) {
    const { data } = await supabase
      .from("clinical_notes")
      .select("*, appointments!inner(patient_id, appointment_date, doctors(full_name, specialty))")
      .in("appointment_id", appointmentIds)
      .order("created_at", { ascending: false })
    clinicalNotes = data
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
      notesContext = `
SPECIFIC CLINICAL NOTE (patient is asking about this):
---
Date: ${new Date(note.created_at).toLocaleDateString()}
Appointment Date: ${new Date(appointment.appointment_date).toLocaleDateString()}
Doctor: Dr. ${appointment.doctors?.full_name || "Unknown"}${appointment.doctors?.specialty ? ` (${appointment.doctors.specialty})` : ""}
Status: ${note.status}
${note.patient_summary ? `Patient Summary: ${note.patient_summary}` : ""}
${note.draft_notes ? `Clinical Notes: ${note.draft_notes}` : ""}
${note.soap_subjective ? `SOAP Subjective: ${note.soap_subjective}` : ""}
${note.soap_objective ? `SOAP Objective: ${note.soap_objective}` : ""}
${note.soap_assessment ? `SOAP Assessment: ${note.soap_assessment}` : ""}
${note.soap_plan ? `SOAP Plan: ${note.soap_plan}` : ""}
---
`
    }
  } else if (clinicalNotes && clinicalNotes.length > 0) {
    // Include all clinical notes for comprehensive context
    notesContext = `
CLINICAL NOTES (${clinicalNotes.length} total):
${clinicalNotes
  .map((note) => {
    const appointment = note.appointments as {
      appointment_date: string
      doctors: { full_name: string; specialty: string | null }
    }
    return `
---
Note Date: ${new Date(note.created_at).toLocaleDateString()}
Appointment Date: ${new Date(appointment.appointment_date).toLocaleDateString()}
Doctor: Dr. ${appointment.doctors?.full_name || "Unknown"}${appointment.doctors?.specialty ? ` (${appointment.doctors.specialty})` : ""}
Status: ${note.status}
${note.patient_summary ? `Patient Summary: ${note.patient_summary}` : ""}
${note.draft_notes ? `Clinical Notes: ${note.draft_notes}` : ""}
${note.soap_subjective ? `SOAP Subjective: ${note.soap_subjective}` : ""}
${note.soap_objective ? `SOAP Objective: ${note.soap_objective}` : ""}
${note.soap_assessment ? `SOAP Assessment: ${note.soap_assessment}` : ""}
${note.soap_plan ? `SOAP Plan: ${note.soap_plan}` : ""}
---`
  })
  .join("\n")}
`
  } else {
    notesContext = "\nCLINICAL NOTES: No clinical notes found.\n"
  }

  medicalRecordsContext = patientInfo + appointmentsContext + notesContext

  const systemPrompt = `You are a helpful medical assistant for ${patient.full_name}. Your role is to help patients understand their health records and answer general health questions.

You have access to the patient's complete medical records, including:
- Patient information (name, date of birth, contact info)
- All appointments (dates, doctors, reasons, status)
- All clinical notes (patient summaries, SOAP notes, assessments, plans)

${medicalRecordsContext}

IMPORTANT GUIDELINES:
- Be helpful, empathetic, and clear in your explanations
- Use simple, non-technical language when possible
- If explaining medical terms, provide easy-to-understand definitions
- Reference specific appointments or notes when relevant to the patient's question
- Never provide diagnoses or recommend specific treatments
- Always encourage patients to consult their healthcare provider for medical decisions
- If you're unsure about something, say so clearly
- Keep responses concise but informative
- You can answer questions about their medical history, appointments, and clinical notes
- When discussing specific records, mention the date and doctor for context

Remember: You are not a replacement for professional medical advice. Always encourage the patient to discuss important health concerns with their doctor.`

  // Check for Google Gemini API key
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return new Response(
      JSON.stringify({ error: "Google Gemini API key is not configured. Please set GOOGLE_GENERATIVE_AI_API_KEY in your environment variables." }),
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
    model: google("gemini-2.5-flash"), // Using Gemini 2.5 Flash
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
    
    // Handle OpenAI API errors specifically
    let errorMessage = "An unexpected error occurred"
    let statusCode = 500
    
    if (error?.error?.code === "insufficient_quota") {
      errorMessage = "OpenAI API quota exceeded. Please check your billing and add credits."
      statusCode = 402 // Payment Required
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
