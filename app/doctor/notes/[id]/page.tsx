import { getSupabaseServerClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft, User, Calendar, FileText } from "lucide-react"
import Link from "next/link"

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

  return (
    <div className="p-8">
      <div className="mb-8">
        <Link href="/doctor/notes" className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="w-4 h-4" />
          Back to Notes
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
          <Button variant="outline" asChild>
            <Link href={`/doctor/patients/${appointment.patient_id}`}>View Patient</Link>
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
                  <p className="whitespace-pre-wrap text-muted-foreground">{note.patient_summary}</p>
                </div>
              )}
              {note.draft_notes && (
                <div>
                  <h3 className="font-semibold mb-2">Draft Notes</h3>
                  <p className="whitespace-pre-wrap text-muted-foreground">{note.draft_notes}</p>
                </div>
              )}
              {!note.patient_summary && !note.draft_notes && (
                <p className="text-muted-foreground">No notes available</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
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

          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Note Details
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
        </div>
      </div>
    </div>
  )
}
