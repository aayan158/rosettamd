import { streamText } from "ai"
import { groq } from "@ai-sdk/groq"
import { getSupabaseServerClient } from "@/lib/supabase/server"

export const maxDuration = 30

export async function POST(req: Request) {
  try {
    const { patientId, appointmentId, doctorInput }: { patientId: string; appointmentId?: string | null; doctorInput: string } =
      await req.json()

    if (!patientId || !doctorInput) {
      return new Response(JSON.stringify({ error: "patientId and doctorInput are required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    const supabase = await getSupabaseServerClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return new Response("Unauthorized", { status: 401 })
    }

    // Verify user is a doctor
    const { data: doctor } = await supabase.from("doctors").select("id, full_name, specialty").eq("id", user.id).single()

    if (!doctor) {
      return new Response("Unauthorized - Doctors only", { status: 401 })
    }

    // Get patient information
    const { data: patient } = await supabase
      .from("patients")
      .select("id, full_name, date_of_birth, email")
      .eq("id", patientId)
      .single()

    if (!patient) {
      return new Response(JSON.stringify({ error: "Patient not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      })
    }

    // Get appointment information if provided
    let appointmentInfo = ""
    if (appointmentId) {
      const { data: appointment } = await supabase
        .from("appointments")
        .select("appointment_date, reason")
        .eq("id", appointmentId)
        .eq("doctor_id", user.id)
        .eq("patient_id", patientId)
        .single()

      if (appointment) {
        appointmentInfo = `
Appointment Date: ${new Date(appointment.appointment_date).toLocaleDateString()}
Reason: ${appointment.reason || "Not specified"}
`
      }
    }

    // Get patient's medical history for context
    const { data: appointments } = await supabase
      .from("appointments")
      .select("id, appointment_date, reason")
      .eq("patient_id", patientId)
      .eq("doctor_id", user.id)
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

    const systemPrompt = `You are an AI assistant helping a doctor create clinical notes. Your task is to generate well-structured, professional clinical documentation based on the doctor's input.

PATIENT INFORMATION:
- Name: ${patient.full_name}
- Date of Birth: ${patient.date_of_birth || "Not provided"}
- Email: ${patient.email || "Not provided"}

${appointmentInfo}

${previousNotes}

DOCTOR'S INPUT:
${doctorInput}

INSTRUCTIONS:
1. Generate comprehensive clinical notes in the following structure:
   - Patient Summary: A brief 2-3 sentence summary of the visit
   - Draft Notes: Detailed clinical notes covering the visit (3-5 paragraphs)
   - SOAP Format:
     * Subjective: Patient's reported symptoms, history, chief complaint
     * Objective: Physical examination findings, vital signs, test results
     * Assessment: Clinical diagnosis, differential diagnosis, clinical impression
     * Plan: Treatment plan, medications prescribed, follow-up instructions

2. Use professional medical terminology appropriately
3. Be thorough but concise
4. Ensure all information from the doctor's input is captured
5. Structure the notes in a clear, organized manner
6. If information is missing, indicate it clearly (e.g., "Not documented" or "Not assessed")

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
      return new Response(
        JSON.stringify({ error: "Groq API key is not configured. Get a free key at https://console.groq.com/" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      )
    }

    const result = await streamText({
      model: groq("llama-3.1-8b-instant"), // Using Groq - FREE tier with Llama 3.1 8B (fast & reliable)
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: "Generate the clinical note based on the doctor's input. Return only valid JSON.",
        },
      ],
      maxOutputTokens: 4000,
    })

    // Get the full response text
    let fullText = ""
    for await (const chunk of result.textStream) {
      fullText += chunk
    }

    // Parse JSON from the response
    // Sometimes the model returns markdown code blocks, so we need to extract JSON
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
        // If that fails, try to fix common issues:
        // 1. Fix unclosed strings
        // 2. Fix trailing commas
        // 3. Try to extract just the JSON object
        
        // Remove any text before the first {
        const firstBrace = jsonText.indexOf("{")
        if (firstBrace > 0) {
          jsonText = jsonText.substring(firstBrace)
        }
        
        // Remove any text after the last }
        const lastBrace = jsonText.lastIndexOf("}")
        if (lastBrace > 0 && lastBrace < jsonText.length - 1) {
          jsonText = jsonText.substring(0, lastBrace + 1)
        }
        
        // Try to fix incomplete JSON by closing unclosed strings/objects
        // This is a simple heuristic - if it fails, we'll return an error
        let fixedJson = jsonText
        
        // Count braces to see if JSON is incomplete
        const openBraces = (fixedJson.match(/\{/g) || []).length
        const closeBraces = (fixedJson.match(/\}/g) || []).length
        
        // If incomplete, try to close it (basic fix)
        if (openBraces > closeBraces) {
          fixedJson += "\n" + "}".repeat(openBraces - closeBraces)
        }
        
        // Remove trailing commas before closing braces/brackets
        fixedJson = fixedJson.replace(/,(\s*[}\]])/g, "$1")
        
        parsed = JSON.parse(fixedJson)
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

      return new Response(JSON.stringify(generatedNote), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    } catch (parseError: any) {
      console.error("Failed to parse JSON:", parseError)
      console.error("Raw response length:", fullText.length)
      console.error("Raw response (first 1000 chars):", fullText.substring(0, 1000))
      console.error("Raw response (last 500 chars):", fullText.substring(Math.max(0, fullText.length - 500)))
      
      // Fallback: try to extract fields manually using regex
      const extractField = (fieldName: string): string => {
        const regex = new RegExp(`"${fieldName}"\\s*:\\s*"([^"]*(?:\\\\.[^"]*)*)"`, "s")
        const match = fullText.match(regex)
        if (match && match[1]) {
          return match[1].replace(/\\"/g, '"').replace(/\\n/g, '\n')
        }
        // Try multiline match
        const multilineRegex = new RegExp(`"${fieldName}"\\s*:\\s*"([\\s\\S]*?)"\\s*[,}]`, "s")
        const multilineMatch = fullText.match(multilineRegex)
        if (multilineMatch && multilineMatch[1]) {
          return multilineMatch[1].replace(/\\"/g, '"').replace(/\\n/g, '\n')
        }
        return ""
      }
      
      // Try to extract fields manually
      const fallbackNote = {
        patient_summary: extractField("patient_summary"),
        draft_notes: extractField("draft_notes"),
        soap_subjective: extractField("soap_subjective"),
        soap_objective: extractField("soap_objective"),
        soap_assessment: extractField("soap_assessment"),
        soap_plan: extractField("soap_plan"),
      }
      
      // If we got at least one field, return it
      if (fallbackNote.patient_summary || fallbackNote.draft_notes) {
        console.log("Using fallback extraction")
        return new Response(JSON.stringify(fallbackNote), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      }
      
      // Last resort: return error with raw response
      return new Response(
        JSON.stringify({
          error: "Failed to parse AI response",
          details: parseError.message,
          raw_response_preview: fullText.substring(0, 1000), // First 1000 chars for debugging
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      )
    }
  } catch (error: any) {
    console.error("Generate note API error:", error)
    return new Response(
      JSON.stringify({
        error: error.message || "An unexpected error occurred",
        details: process.env.NODE_ENV === "development" ? String(error) : undefined,
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    )
  }
}
