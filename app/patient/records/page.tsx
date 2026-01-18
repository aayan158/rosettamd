import { getSupabaseServerClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileText } from "lucide-react"
import Link from "next/link"

export default async function RecordsPage() {
  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Get notes through appointments
  // First get appointment IDs for this patient
  const { data: patientAppointments } = await supabase
    .from("appointments")
    .select("id")
    .eq("patient_id", user!.id)

  const appointmentIds = patientAppointments?.map((apt) => apt.id) || []

  let notes = null
  if (appointmentIds.length > 0) {
    const { data } = await supabase
      .from("clinical_notes")
      .select("*, appointments!inner(doctor_id, doctors(full_name, specialty))")
      .in("appointment_id", appointmentIds)
      .eq("status", "approved") // Only show approved notes to patients
      .order("created_at", { ascending: false })
    notes = data
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">My Records</h1>
        <p className="text-muted-foreground mt-1">View your clinical notes and medical history</p>
      </div>

      {notes && notes.length > 0 ? (
        <div className="space-y-4">
          {notes.map((note) => (
            <Card key={note.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <FileText className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <CardTitle>Clinical Note</CardTitle>
                      <CardDescription>
                        Dr. {(note.appointments as { doctors: { full_name: string; specialty: string | null } })?.doctors?.full_name || "Unknown"} •{" "}
                        {new Date(note.created_at).toLocaleDateString()}
                        {" • "}
                        <span className="capitalize">{note.status}</span>
                      </CardDescription>
                    </div>
                  </div>
                  <Link href={`/patient/records/${note.id}`}>
                    <Button variant="ghost" size="sm">
                      View
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground line-clamp-2">
                  {note.patient_summary || note.draft_notes || "No summary available"}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
              <FileText className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-2">No records yet</h3>
            <p className="text-muted-foreground text-center">
              Your clinical notes will appear here after your healthcare provider creates them.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
