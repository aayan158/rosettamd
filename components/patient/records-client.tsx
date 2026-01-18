"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileText, ArrowRight, Calendar, User } from "lucide-react"
import Link from "next/link"

interface RecordsPageClientProps {
  notes: any[]
}

export function RecordsPageClient({ notes }: RecordsPageClientProps) {
  return (
    <div className="p-8">
      <div className="mb-8 relative">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent rounded-2xl blur-3xl -z-10" />
        <div className="relative">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent mb-2">
            My Records
          </h1>
          <p className="text-lg text-muted-foreground">View your clinical notes and medical history</p>
        </div>
      </div>

      {notes && notes.length > 0 ? (
        <div className="space-y-4">
          {notes.map((note, index) => {
            const doctor = (note.appointments as { doctors: { full_name: string; specialty: string | null } })?.doctors
            return (
              <Card
                key={note.id}
                className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-2 hover:border-primary/50"
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg">
                        <FileText className="w-7 h-7 text-primary" />
                      </div>
                      <div className="flex-1">
                        <CardTitle className="mb-1">Clinical Note</CardTitle>
                        <CardDescription className="flex flex-wrap items-center gap-3">
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            Dr. {doctor?.full_name || "Unknown"}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(note.created_at).toLocaleDateString()}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium capitalize">
                            {note.status}
                          </span>
                        </CardDescription>
                      </div>
                    </div>
                    <Link href={`/patient/records/${note.id}`}>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300"
                      >
                        View
                        <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground line-clamp-2 leading-relaxed">
                    {note.patient_summary || note.draft_notes || "No summary available"}
                  </p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-secondary to-secondary/50 flex items-center justify-center mb-6 shadow-lg">
              <FileText className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No records yet</h3>
            <p className="text-muted-foreground text-center max-w-md">
              Your clinical notes will appear here after your healthcare provider creates and approves them.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
