import { getSupabaseServerClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, FileText } from "lucide-react"
import Link from "next/link"

export default async function NotesPage() {
  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: notes } = await supabase
    .from("clinical_notes")
    .select("*, patients(full_name)")
    .eq("doctor_id", user!.id)
    .order("created_at", { ascending: false })

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Clinical Notes</h1>
          <p className="text-muted-foreground mt-1">View and manage patient documentation</p>
        </div>
        <Button asChild>
          <Link href="/doctor/notes/new">
            <Plus className="w-4 h-4 mr-2" />
            New Note
          </Link>
        </Button>
      </div>

      {notes && notes.length > 0 ? (
        <div className="space-y-4">
          {notes.map((note) => (
            <Card key={note.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>{note.title}</CardTitle>
                    <CardDescription>
                      {(note.patients as { full_name: string })?.full_name} •{" "}
                      {new Date(note.created_at).toLocaleDateString()}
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
                <p className="text-muted-foreground line-clamp-2">{note.content}</p>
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
