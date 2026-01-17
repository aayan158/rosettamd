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

  const { data: notes } = await supabase
    .from("clinical_notes")
    .select("*, doctors(full_name)")
    .eq("patient_id", user!.id)
    .order("created_at", { ascending: false })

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
                      <CardTitle>{note.title}</CardTitle>
                      <CardDescription>
                        Dr. {(note.doctors as { full_name: string })?.full_name} •{" "}
                        {new Date(note.created_at).toLocaleDateString()}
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
