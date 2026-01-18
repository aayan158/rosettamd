import { getSupabaseServerClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Plus, FileText, Sparkles, Mic, User, Clock, ChevronDown } from "lucide-react"
import Link from "next/link"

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

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Clinical Notes</h1>
          <p className="text-muted-foreground mt-1">View and manage patient documentation</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" asChild>
            <Link href="/doctor/notes/ai">
              <Sparkles className="w-4 h-4 mr-2" />
              AI Assistant
            </Link>
          </Button>
        <Button asChild>
          <Link href="/doctor/notes/new">
            <Plus className="w-4 h-4 mr-2" />
            New Note
          </Link>
        </Button>
        </div>
      </div>

      {notes && notes.length > 0 ? (() => {
        // Group notes by patient
        const notesByPatient = new Map<string, typeof notes>()
        
        notes.forEach((note: any) => {
          const appointment = note.appointments as { 
            patients: { full_name: string; email: string } | null
            patient_id: string
          } | null
          const patientId = appointment?.patient_id || "unknown"
          const patientName = appointment?.patients?.full_name || "Unknown Patient"
          
          if (!notesByPatient.has(patientId)) {
            notesByPatient.set(patientId, [])
          }
          notesByPatient.get(patientId)!.push(note)
        })
        
        // Sort patients by name
        const sortedPatients = Array.from(notesByPatient.entries()).sort((a, b) => {
          const aName = (a[1][0]?.appointments as any)?.patients?.full_name || ""
          const bName = (b[1][0]?.appointments as any)?.patients?.full_name || ""
          return aName.localeCompare(bName)
        })
        
        return (
          <Accordion type="multiple" className="space-y-2">
            {sortedPatients.map(([patientId, patientNotes]) => {
              const firstNote = patientNotes[0]
              const appointment = firstNote.appointments as { 
                patients: { full_name: string; email: string } | null
              } | null
              const patient = appointment?.patients
              const notesCount = patientNotes.length
              const transcriptsCount = patientNotes.filter((n: any) => n.transcript).length
              
              return (
                <AccordionItem key={patientId} value={patientId} className="border rounded-lg px-4 bg-card">
                  <AccordionTrigger className="hover:no-underline">
                    <div className="flex items-center justify-between w-full pr-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <User className="w-5 h-5 text-primary" />
                        </div>
                        <div className="text-left">
                          <div className="font-semibold text-lg">
                            {patient?.full_name || "Unknown Patient"}
                          </div>
                          {patient?.email && (
                            <div className="text-sm text-muted-foreground">{patient.email}</div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>{notesCount} {notesCount === 1 ? "note" : "notes"}</span>
                        {transcriptsCount > 0 && (
                          <span className="flex items-center gap-1 text-blue-600">
                            <Mic className="w-4 h-4" />
                            {transcriptsCount} {transcriptsCount === 1 ? "transcription" : "transcriptions"}
                          </span>
                        )}
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-3 pt-2">
                      {[...patientNotes]
                        .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                        .map((note: any) => {
                        const hasTranscript = !!note.transcript
                        const transcriptionTime = note.transcription_timestamp
                        
                        return (
                          <Card key={note.id} className="hover:shadow-md transition-shadow">
                            <CardHeader>
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <CardDescription className="flex flex-wrap items-center gap-3">
                                    <span className="flex items-center gap-1">
                                      <Clock className="w-3 h-3" />
                                      {new Date(note.created_at).toLocaleDateString()} at{" "}
                                      {new Date(note.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                    </span>
                                    <span
                                      className={`capitalize text-xs px-2 py-0.5 rounded ${
                                        note.status === "approved"
                                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                                          : note.status === "ready_for_review"
                                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                                            : "bg-muted"
                                      }`}
                                    >
                                      {note.status === "approved" ? "✓ Approved" : note.status === "ready_for_review" ? "⏳ Ready for Review" : "📝 Draft"}
                                    </span>
                                    {hasTranscript && (
                                      <span className="flex items-center gap-1 text-blue-600 text-xs font-medium">
                                        <Mic className="w-3 h-3" />
                                        Transcribed
                                        {transcriptionTime && (
                                          <span className="text-muted-foreground">
                                            {" "}• {new Date(transcriptionTime).toLocaleDateString()} at{" "}
                                            {new Date(transcriptionTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                          </span>
                                        )}
                                      </span>
                                    )}
                                  </CardDescription>
                                </div>
                                <Link href={`/doctor/notes/${note.id}`}>
                                  <Button variant="ghost" size="sm">
                                    View
                                  </Button>
                                </Link>
                              </div>
                            </CardHeader>
                            <CardContent>
                              <div className="space-y-2">
                                {hasTranscript && (
                                  <div className="flex items-center gap-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded w-fit">
                                    <Mic className="w-3 h-3" />
                                    <span>Audio transcription available</span>
                                  </div>
                                )}
                                <p className="text-muted-foreground line-clamp-2">
                                  {note.patient_summary || note.draft_notes || note.transcript?.substring(0, 150) || "No summary available"}
                                </p>
                              </div>
                            </CardContent>
                          </Card>
                        )
                      })}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              )
            })}
          </Accordion>
        )
      })() : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
              <FileText className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-2">No clinical notes yet</h3>
            <p className="text-muted-foreground text-center mb-4">Start documenting patient visits</p>
            <Button asChild>
              <Link href="/doctor/notes/new">
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Note
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
