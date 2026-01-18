import { getSupabaseServerClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft, User, Calendar, FileText, Mic, Clock, Edit } from "lucide-react"
import Link from "next/link"
import { DeleteNoteButton } from "@/components/doctor/delete-note-button"
import { ApproveNoteButton } from "@/components/doctor/approve-note-button"

export default async function NoteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Get the note first
  const { data: note } = await supabase
    .from("clinical_notes")
    .select("*")
    .eq("id", id)
    .single()

  if (!note) {
    notFound()
  }

  // Get the appointment and verify it belongs to this doctor
  const { data: appointment } = await supabase
    .from("appointments")
    .select("patient_id, patients(full_name, email, date_of_birth)")
    .eq("id", note.appointment_id)
    .eq("doctor_id", user!.id)
    .single()

  if (!appointment) {
    notFound()
  }

  const patient = appointment.patients as { full_name: string; email: string; date_of_birth: string | null }

  // Get transcript and transcription timestamp
  let transcript = (note as any).transcript || null
  let transcriptionTimestamp: string | null = null
  
  if (transcript) {
    // If transcript is in the note, use note's updated_at as transcription time
    transcriptionTimestamp = note.updated_at
  }
  
  if (!transcript && note.appointment_id) {
    const { data: recordingSessions } = await supabase
      .from("recording_sessions")
      .select("transcript, updated_at, created_at")
      .eq("appointment_id", note.appointment_id)
      .not("transcript", "is", null)
      .order("updated_at", { ascending: false })
      .limit(1)
    
    const recordingSession = recordingSessions && recordingSessions.length > 0 ? recordingSessions[0] : null
    if (recordingSession?.transcript) {
      transcript = recordingSession.transcript
      transcriptionTimestamp = recordingSession.updated_at || recordingSession.created_at
    }
  }

  return (
    <div className="p-8 animate-in fade-in duration-500">
      <div className="mb-8">
        <Link href="/doctor/notes" className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 group transition-colors duration-300">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Notes
        </Link>

        <div className="flex items-start justify-between relative">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent rounded-2xl blur-3xl -z-10" />
          <div className="relative flex-1">
            <div className="flex items-center gap-4 mb-3">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center shadow-lg">
                <User className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent mb-2">
                  {patient?.full_name || "Clinical Note"}
                </h1>
                {patient?.email && (
                  <p className="text-lg text-muted-foreground">{patient.email}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Created {new Date(note.created_at).toLocaleDateString()} at{" "}
                {new Date(note.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
              <span
                className={`px-2 py-0.5 rounded capitalize ${
                  note.status === "approved"
                    ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                    : note.status === "ready_for_review"
                      ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                      : "bg-muted"
                }`}
              >
                {note.status === "approved" ? "✓ Approved" : note.status === "ready_for_review" ? "⏳ Ready for Review" : "📝 Draft"}
              </span>
              {transcript && (
                <span className="flex items-center gap-1 text-blue-600">
                  <Mic className="w-3 h-3" />
                  Has Transcription
                </span>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href={`/doctor/patients/${appointment.patient_id}`}>View Patient</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href={`/doctor/notes/${id}/edit`}>
                <Edit className="w-4 h-4 mr-2" />
                Edit Note
              </Link>
            </Button>
            <ApproveNoteButton noteId={id} currentStatus={note.status} />
            <DeleteNoteButton noteId={id} />
          </div>
        </div>
      </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <Card className="hover:shadow-xl transition-all duration-300 animate-in slide-in-from-bottom-4">
                  <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent">
                    <CardTitle className="flex items-center gap-2 text-xl">
                      <FileText className="w-6 h-6 text-primary" />
                      Clinical Notes
                    </CardTitle>
                  </CardHeader>
            <CardContent className="space-y-6">
              {/* Transcription Section - Always Visible */}
              <div className="border-b pb-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Mic className="w-4 h-4" />
                    Transcription
                  </h3>
                  {transcriptionTimestamp && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      <span>
                        Transcribed on {new Date(transcriptionTimestamp).toLocaleDateString()} at{" "}
                        {new Date(transcriptionTimestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  )}
                </div>
                {transcript ? (
                  <div className="bg-muted/50 rounded-lg p-4 border border-blue-200">
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">{transcript}</p>
                  </div>
                ) : (
                  <div className="bg-muted/50 rounded-lg p-4">
                    <p className="text-sm text-muted-foreground italic">
                      No transcription available yet. Transcription may still be processing, or the audio recording may not have been transcribed.
                    </p>
                  </div>
                )}
              </div>
              {note.patient_summary && (
                <div>
                  <h3 className="font-semibold mb-2">Patient Summary</h3>
                  <p className="whitespace-pre-wrap text-muted-foreground">{note.patient_summary}</p>
                </div>
              )}
              {note.draft_notes && (
                <div>
                  <h3 className="font-semibold mb-2">Draft Notes</h3>
                  <p className="whitespace-pre-wrap text-muted-foreground">{note.draft_notes}</p>
                </div>
              )}
              {(note.soap_subjective || note.soap_objective || note.soap_assessment || note.soap_plan) && (
                <div className="space-y-4 pt-4 border-t">
                  <h3 className="font-semibold mb-4">SOAP Notes</h3>
                  {note.soap_subjective && (
                    <div>
                      <p className="text-sm text-muted-foreground font-medium mb-1">Subjective</p>
                      <p className="whitespace-pre-wrap text-muted-foreground">{note.soap_subjective}</p>
                    </div>
                  )}
                  {note.soap_objective && (
                    <div>
                      <p className="text-sm text-muted-foreground font-medium mb-1">Objective</p>
                      <p className="whitespace-pre-wrap text-muted-foreground">{note.soap_objective}</p>
                    </div>
                  )}
                  {note.soap_assessment && (
                    <div>
                      <p className="text-sm text-muted-foreground font-medium mb-1">Assessment</p>
                      <p className="whitespace-pre-wrap text-muted-foreground">{note.soap_assessment}</p>
                    </div>
                  )}
                  {note.soap_plan && (
                    <div>
                      <p className="text-sm text-muted-foreground font-medium mb-1">Plan</p>
                      <p className="whitespace-pre-wrap text-muted-foreground">{note.soap_plan}</p>
                    </div>
                  )}
                </div>
              )}
              {!transcript && !note.patient_summary && !note.draft_notes && !(note.soap_subjective || note.soap_objective || note.soap_assessment || note.soap_plan) && (
                <p className="text-muted-foreground">No notes available</p>
              )}
            </CardContent>
          </Card>
        </div>

              <div className="space-y-4">
                <Card className="hover:shadow-lg transition-all duration-300 animate-in slide-in-from-right-4">
                  <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent">
                    <CardTitle className="flex items-center gap-2">
                      <User className="w-5 h-5 text-primary" />
                      Patient Information
                    </CardTitle>
                  </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Name</p>
                <p className="font-medium">{patient?.full_name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-medium">{patient?.email}</p>
              </div>
              {patient?.date_of_birth && (
                <div>
                  <p className="text-sm text-muted-foreground">Date of Birth</p>
                  <p className="font-medium">{patient.date_of_birth}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-all duration-300 animate-in slide-in-from-right-4">
            <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent">
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                Note Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <p
                  className={`font-medium capitalize ${
                    note.status === "approved"
                      ? "text-green-600"
                      : note.status === "ready_for_review"
                        ? "text-yellow-600"
                        : ""
                  }`}
                >
                  {note.status === "approved" ? "✓ Approved" : note.status === "ready_for_review" ? "⏳ Ready for Review" : "📝 Draft"}
                </p>
                {note.status !== "approved" && (
                  <p className="text-xs text-muted-foreground mt-1">
                    This note is not visible to the patient until approved.
                  </p>
                )}
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Created</p>
                <p className="font-medium">{new Date(note.created_at).toLocaleString()}</p>
              </div>
              {note.updated_at !== note.created_at && (
                <div>
                  <p className="text-sm text-muted-foreground">Last Updated</p>
                  <p className="font-medium">{new Date(note.updated_at).toLocaleString()}</p>
                </div>
              )}
              {note.status === "approved" && (note as any).approved_at && (
                <div>
                  <p className="text-sm text-muted-foreground">Approved</p>
                  <p className="font-medium">{new Date((note as any).approved_at).toLocaleString()}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
