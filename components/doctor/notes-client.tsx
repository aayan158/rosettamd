"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Plus, FileText, Sparkles, Mic, User, Clock, AlertTriangle, CheckCircle2, ArrowRight } from "lucide-react"
import Link from "next/link"

interface NotesPageClientProps {
  notes: any[]
}

export function NotesPageClient({ notes }: NotesPageClientProps) {
  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8 relative">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent rounded-2xl blur-3xl -z-10" />
        <div className="relative flex-1 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent mb-2">
              Clinical Notes
            </h1>
            <p className="text-lg text-muted-foreground">View and manage patient documentation</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" asChild className="hover:shadow-lg transition-all duration-300">
              <Link href="/doctor/notes/ai">
                <Sparkles className="w-4 h-4 mr-2" />
                AI Assistant
              </Link>
            </Button>
            <Button asChild className="bg-gradient-to-r from-primary to-primary/90 hover:shadow-xl hover:scale-105 transition-all duration-300">
              <Link href="/doctor/notes/new">
                <Plus className="w-4 h-4 mr-2" />
                New Note
              </Link>
            </Button>
          </div>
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
          <Accordion type="multiple" className="space-y-3">
            {sortedPatients.map(([patientId, patientNotes], patientIndex) => {
              const firstNote = patientNotes[0]
              const appointment = firstNote.appointments as { 
                patients: { full_name: string; email: string } | null
              } | null
              const patient = appointment?.patients
              const notesCount = patientNotes.length
              const transcriptsCount = patientNotes.filter((n: any) => n.transcript).length
              
              return (
                <AccordionItem 
                  key={patientId} 
                  value={patientId} 
                  className="border-2 rounded-xl px-4 bg-card hover:border-primary/50 transition-all duration-300"
                >
                  <AccordionTrigger className="hover:no-underline py-6">
                    <div className="flex items-center justify-between w-full pr-4">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center shadow-lg">
                          <User className="w-7 h-7 text-primary" />
                        </div>
                        <div className="text-left">
                          <div className="font-bold text-lg">
                            {patient?.full_name || "Unknown Patient"}
                          </div>
                          {patient?.email && (
                            <div className="text-sm text-muted-foreground">{patient.email}</div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="px-3 py-1 rounded-full bg-secondary font-medium">{notesCount} {notesCount === 1 ? "note" : "notes"}</span>
                        {transcriptsCount > 0 && (
                          <span className="flex items-center gap-1 text-blue-600 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/20 font-medium">
                            <Mic className="w-4 h-4" />
                            {transcriptsCount} {transcriptsCount === 1 ? "transcription" : "transcriptions"}
                          </span>
                        )}
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-3 pt-2 pb-4">
                      {[...patientNotes]
                        .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                        .map((note: any, noteIndex: number) => {
                        const hasTranscript = !!note.transcript
                        const transcriptionTime = note.transcription_timestamp
                        
                        let statusBadgeClass = "bg-muted"
                        let statusIcon = null
                        if (note.status === "approved") {
                          statusBadgeClass = "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400"
                          statusIcon = <CheckCircle2 className="w-3 h-3" />
                        } else if (note.status === "ready_for_review") {
                          statusBadgeClass = "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400"
                          statusIcon = <AlertTriangle className="w-3 h-3" />
                        } else if (note.status === "draft") {
                          statusBadgeClass = "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                        }

                        return (
                          <Card 
                            key={note.id} 
                            className="hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-2 hover:border-primary/50 group"
                          >
                            <CardHeader>
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <CardDescription className="flex flex-wrap items-center gap-3">
                                    <span className="flex items-center gap-1">
                                      <Clock className="w-3 h-3" />
                                      {new Date(note.created_at).toLocaleDateString()} at{" "}
                                      {new Date(note.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                    </span>
                                    <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${statusBadgeClass}`}>
                                      {statusIcon}
                                      <span className="capitalize">{note.status.replace(/_/g, ' ')}</span>
                                    </span>
                                    {hasTranscript && (
                                      <span className="flex items-center gap-1 text-blue-600 text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/20">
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
                                  <Button variant="ghost" size="sm" className="group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                                    View
                                    <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                                  </Button>
                                </Link>
                              </div>
                            </CardHeader>
                            <CardContent>
                              <div className="space-y-2">
                                {hasTranscript && (
                                  <div className="flex items-center gap-2 text-xs text-blue-600 bg-blue-50 dark:bg-blue-950/20 px-3 py-1.5 rounded-lg w-fit">
                                    <Mic className="w-3 h-3" />
                                    <span>Audio transcription available</span>
                                  </div>
                                )}
                                <p className="text-muted-foreground line-clamp-2 leading-relaxed">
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
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-secondary to-secondary/50 flex items-center justify-center mb-6 shadow-lg">
              <FileText className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No clinical notes yet</h3>
            <p className="text-muted-foreground text-center max-w-md mb-6">
              Start documenting patient visits to see them here.
            </p>
            <Button asChild className="bg-gradient-to-r from-primary to-primary/90 hover:shadow-xl hover:scale-105 transition-all duration-300">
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
