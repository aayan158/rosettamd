import { getSupabaseServerClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft, FileText, User, Calendar, MessageSquare } from "lucide-react"
import Link from "next/link"

export default async function RecordDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Get the note first - only approved notes are visible to patients (enforced by RLS)
  const { data: note } = await supabase
    .from("clinical_notes")
    .select("*")
    .eq("id", id)
    .eq("status", "approved") // Only allow viewing approved notes
    .single()

  if (!note) {
    notFound()
  }

  // Get the appointment and verify it belongs to this patient
  const { data: appointment } = await supabase
    .from("appointments")
    .select("doctor_id, doctors(full_name, specialty)")
    .eq("id", note.appointment_id)
    .eq("patient_id", user!.id)
    .single()

  if (!appointment) {
    notFound()
  }

  const doctor = appointment.doctors as { full_name: string; specialty: string | null }

  return (
    <div className="p-8">
      <div className="mb-8">
        <Link
          href="/patient/records"
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Records
        </Link>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold">Clinical Note</h1>
            <p className="text-muted-foreground mt-1">
              Created on {new Date(note.created_at).toLocaleDateString()} at{" "}
              {new Date(note.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              {" • "}
              <span className="capitalize">{note.status}</span>
            </p>
          </div>
          <Button asChild>
            <Link href={`/patient/ask?context=${id}`}>
              <MessageSquare className="w-4 h-4 mr-2" />
              Ask About This
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Clinical Notes
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {note.patient_summary && (
                <div>
                  <h3 className="font-semibold mb-2">Patient Summary</h3>
                  <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed">{note.patient_summary}</p>
                </div>
              )}
              {note.draft_notes && (
                <div>
                  <h3 className="font-semibold mb-2">Clinical Notes</h3>
                  <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed">{note.draft_notes}</p>
                </div>
              )}
              {(note.soap_subjective || note.soap_objective || note.soap_assessment || note.soap_plan) && (
                <div className="space-y-4 pt-4 border-t">
                  <h3 className="font-semibold mb-4">SOAP Notes</h3>
                  {note.soap_subjective && (
                    <div>
                      <p className="text-sm text-muted-foreground font-medium mb-1">Subjective</p>
                      <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed">{note.soap_subjective}</p>
                    </div>
                  )}
                  {note.soap_objective && (
                    <div>
                      <p className="text-sm text-muted-foreground font-medium mb-1">Objective</p>
                      <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed">{note.soap_objective}</p>
                    </div>
                  )}
                  {note.soap_assessment && (
                    <div>
                      <p className="text-sm text-muted-foreground font-medium mb-1">Assessment</p>
                      <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed">{note.soap_assessment}</p>
                    </div>
                  )}
                  {note.soap_plan && (
                    <div>
                      <p className="text-sm text-muted-foreground font-medium mb-1">Plan</p>
                      <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed">{note.soap_plan}</p>
                    </div>
                  )}
                </div>
              )}
              {!note.patient_summary && !note.draft_notes && !(note.soap_subjective || note.soap_objective || note.soap_assessment || note.soap_plan) && (
                <p className="text-muted-foreground">No notes available</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Healthcare Provider
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Doctor</p>
                <p className="font-medium">Dr. {doctor?.full_name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Specialty</p>
                <p className="font-medium">{doctor?.specialty || "General Practice"}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Record Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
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
            </CardContent>
          </Card>

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <MessageSquare className="w-5 h-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Have questions?</p>
                  <p className="text-xs text-muted-foreground">
                    Use our AI assistant to help you understand this record.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
