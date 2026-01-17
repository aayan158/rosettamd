import { consumeStream, convertToModelMessages, streamText, type UIMessage } from "ai"
import { getSupabaseServerClient } from "@/lib/supabase/server"

export const maxDuration = 30

export async function POST(req: Request) {
  const { messages, contextNoteId }: { messages: UIMessage[]; contextNoteId?: string } = await req.json()

  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return new Response("Unauthorized", { status: 401 })
  }

  // Verify user is a patient
  const { data: patient } = await supabase.from("patients").select("id, full_name").eq("id", user.id).single()

  if (!patient) {
    return new Response("Unauthorized", { status: 401 })
  }

  // Fetch patient's clinical notes for context
  let notesContext = ""

  if (contextNoteId) {
    // Fetch specific note if provided
    const { data: note } = await supabase
      .from("clinical_notes")
      .select("title, content, created_at, doctors(full_name)")
      .eq("id", contextNoteId)
      .eq("patient_id", user.id)
      .single()

    if (note) {
      const doctor = note.doctors as { full_name: string }
      notesContext = `
The patient is asking about this specific clinical note:
---
Title: ${note.title}
Date: ${new Date(note.created_at).toLocaleDateString()}
Doctor: Dr. ${doctor?.full_name}
Content: ${note.content}
---
`
    }
  } else {
    // Fetch recent notes for general context
    const { data: notes } = await supabase
      .from("clinical_notes")
      .select("title, content, created_at, doctors(full_name)")
      .eq("patient_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5)

    if (notes && notes.length > 0) {
      notesContext = `
Here are the patient's recent clinical notes for context:
${notes
  .map((note) => {
    const doctor = note.doctors as { full_name: string }
    return `
---
Title: ${note.title}
Date: ${new Date(note.created_at).toLocaleDateString()}
Doctor: Dr. ${doctor?.full_name}
Content: ${note.content}
---`
  })
  .join("\n")}
`
    }
  }

  const systemPrompt = `You are a helpful medical assistant for ${patient.full_name}. Your role is to help patients understand their health records and answer general health questions.

IMPORTANT GUIDELINES:
- Be helpful, empathetic, and clear in your explanations
- Use simple, non-technical language when possible
- If explaining medical terms, provide easy-to-understand definitions
- Never provide diagnoses or recommend specific treatments
- Always encourage patients to consult their healthcare provider for medical decisions
- If you're unsure about something, say so clearly
- Keep responses concise but informative

${notesContext}

Remember: You are not a replacement for professional medical advice. Always encourage the patient to discuss important health concerns with their doctor.`

  const prompt = convertToModelMessages(messages)

  // Check for OpenAI API key
  if (!process.env.OPENAI_API_KEY) {
    return new Response(
      JSON.stringify({ error: "OpenAI API key is not configured. Please set OPENAI_API_KEY in your environment variables." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    )
  }

  const result = streamText({
    model: "openai/gpt-4-turbo", // Using GPT-4 Turbo for better quality, can change to "openai/gpt-3.5-turbo" for lower cost
    system: systemPrompt,
    messages: prompt,
    abortSignal: req.signal,
    maxOutputTokens: 1000,
  })

  return result.toUIMessageStreamResponse({
    onFinish: async ({ isAborted }) => {
      if (isAborted) {
        console.log("Chat aborted")
      }

      // Optionally save the question to the database
      const lastUserMessage = messages[messages.length - 1]
      if (lastUserMessage?.role === "user") {
        const textPart = lastUserMessage.parts?.find((p) => p.type === "text")
        if (textPart && "text" in textPart) {
          await supabase.from("patient_questions").insert({
            patient_id: user.id,
            question: textPart.text,
            context_note_id: contextNoteId || null,
          })
        }
      }
    },
    consumeSseStream: consumeStream,
  })
}
