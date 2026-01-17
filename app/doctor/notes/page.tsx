import { getSupabaseServerClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, FileText, Sparkles } from "lucide-react"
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
      .select("*, appointments(patient_id, patients(full_name))")
      .in("appointment_id", appointmentIds)
      .order("created_at", { ascending: false })
    notes = data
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

      {notes && notes.length > 0 ? (
        <div className="space-y-4">
          {notes.map((note) => (
            <Card key={note.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>Clinical Note</CardTitle>
                    <CardDescription>
                      {(note.appointments as { patients: { full_name: string } })?.patients?.full_name || "Unknown Patient"} •{" "}
                      {new Date(note.created_at).toLocaleDateString()}
                      {" • "}
                      <span className="capitalize">{note.status}</span>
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
