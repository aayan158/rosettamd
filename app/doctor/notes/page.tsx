import { getSupabaseServerClient } from "@/lib/supabase/server"
import { NotesPageClient } from "@/components/doctor/notes-client"

export default async function NotesPage() {
  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Get notes through appointments
  const { data: appointments } = await supabase
    .from("appointments")
    .select("id")
    .eq("doctor_id", user!.id)

  const appointmentIds = appointments?.map((apt) => apt.id) || []

  let notes = null
  if (appointmentIds.length > 0) {
    const { data } = await supabase
      .from("clinical_notes")
      .select("*, appointments(patient_id, appointment_date, patients(full_name, email))")
      .in("appointment_id", appointmentIds)
      .order("created_at", { ascending: false })
    notes = data
    
    // Sort notes by patient name, then by created_at
    if (notes) {
      notes.sort((a: any, b: any) => {
        const aPatient = (a.appointments as any)?.patients?.full_name || ""
        const bPatient = (b.appointments as any)?.patients?.full_name || ""
        if (aPatient !== bPatient) {
          return aPatient.localeCompare(bPatient)
        }
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      })
    }
  }
  
  // Get transcription timestamps from recording_sessions for notes with transcripts
  if (notes && notes.length > 0) {
    const notesWithTranscripts = notes.filter((n: any) => n.transcript)
    if (notesWithTranscripts.length > 0) {
      const appointmentIdsForTranscripts = notesWithTranscripts.map((n: any) => n.appointment_id).filter(Boolean)
      
      if (appointmentIdsForTranscripts.length > 0) {
        const { data: recordingSessions } = await supabase
          .from("recording_sessions")
          .select("appointment_id, updated_at, created_at")
          .in("appointment_id", appointmentIdsForTranscripts)
          .not("transcript", "is", null)
          .order("updated_at", { ascending: false })
        
        // Map transcription timestamps to notes
        if (recordingSessions) {
          notes = notes.map((note: any) => {
            const session = recordingSessions.find((s) => s.appointment_id === note.appointment_id)
            return {
              ...note,
              transcription_timestamp: session?.updated_at || session?.created_at || note.updated_at,
            }
          })
        }
      }
    }
  }

  return <NotesPageClient notes={notes || []} />
}
