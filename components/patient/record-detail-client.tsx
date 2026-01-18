"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft, FileText, User, Calendar, MessageSquare, Sparkles } from "lucide-react"
import Link from "next/link"

interface RecordDetailClientProps {
  note: any
  doctor: { full_name: string; specialty: string | null }
  noteId: string
}

export function RecordDetailClient({ note, doctor, noteId }: RecordDetailClientProps) {
  return (
    <div className="p-8">
      <div className="mb-8">
        <Link
          href="/patient/records"
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 group transition-colors duration-300"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Records
        </Link>

        <div className="flex items-start justify-between mb-6">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent rounded-2xl blur-3xl -z-10" />
            <div className="relative">
              <h1 className="text-4xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent mb-2">
                Clinical Note
              </h1>
              <p className="text-muted-foreground">
                Created on {new Date(note.created_at).toLocaleDateString()} at{" "}
                {new Date(note.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                {" • "}
                <span className="capitalize px-2 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
                  {note.status}
                </span>
              </p>
            </div>
          </div>
          <Button
            asChild
            className="bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
          >
            <Link href={`/patient/ask?context=${noteId}`}>
              <MessageSquare className="w-4 h-4 mr-2" />
              Ask About This
              <Sparkles className="w-4 h-4 ml-2" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card className="hover:shadow-xl transition-all duration-300">
            <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent">
              <CardTitle className="flex items-center gap-2 text-xl">
                <FileText className="w-6 h-6 text-primary" />
                Clinical Notes
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
              {note.patient_summary && (
                <div>
                  <h3 className="font-semibold mb-3 text-lg">Patient Summary</h3>
                  <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed bg-secondary/30 p-4 rounded-lg">
                    {note.patient_summary}
                  </p>
                </div>
              )}
              {note.draft_notes && (
                <div>
                  <h3 className="font-semibold mb-3 text-lg">Clinical Notes</h3>
                  <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed bg-secondary/30 p-4 rounded-lg">
                    {note.draft_notes}
                  </p>
                </div>
              )}
              {(note.soap_subjective || note.soap_objective || note.soap_assessment || note.soap_plan) && (
                <div className="space-y-4 pt-6 border-t">
                  <h3 className="font-semibold mb-4 text-lg">SOAP Notes</h3>
                  <div className="space-y-4">
                    {note.soap_subjective && (
                      <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-lg border border-blue-200 dark:border-blue-900/30">
                        <p className="text-sm text-blue-700 dark:text-blue-400 font-medium mb-2">Subjective</p>
                        <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed">
                          {note.soap_subjective}
                        </p>
                      </div>
                    )}
                    {note.soap_objective && (
                      <div className="bg-green-50 dark:bg-green-950/20 p-4 rounded-lg border border-green-200 dark:border-green-900/30">
                        <p className="text-sm text-green-700 dark:text-green-400 font-medium mb-2">Objective</p>
                        <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed">{note.soap_objective}</p>
                      </div>
                    )}
                    {note.soap_assessment && (
                      <div className="bg-purple-50 dark:bg-purple-950/20 p-4 rounded-lg border border-purple-200 dark:border-purple-900/30">
                        <p className="text-sm text-purple-700 dark:text-purple-400 font-medium mb-2">Assessment</p>
                        <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed">
                          {note.soap_assessment}
                        </p>
                      </div>
                    )}
                    {note.soap_plan && (
                      <div className="bg-orange-50 dark:bg-orange-950/20 p-4 rounded-lg border border-orange-200 dark:border-orange-900/30">
                        <p className="text-sm text-orange-700 dark:text-orange-400 font-medium mb-2">Plan</p>
                        <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed">{note.soap_plan}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
              {!note.patient_summary && !note.draft_notes && !(note.soap_subjective || note.soap_objective || note.soap_assessment || note.soap_plan) && (
                <p className="text-muted-foreground text-center py-8">No notes available</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="hover:shadow-lg transition-all duration-300">
            <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent">
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5 text-primary" />
                Healthcare Provider
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Doctor</p>
                <p className="font-semibold text-lg">Dr. {doctor?.full_name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Specialty</p>
                <p className="font-medium">{doctor?.specialty || "General Practice"}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-all duration-300">
            <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent">
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                Record Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Created</p>
                <p className="font-medium">{new Date(note.created_at).toLocaleString()}</p>
              </div>
              {note.updated_at !== note.created_at && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Last Updated</p>
                  <p className="font-medium">{new Date(note.updated_at).toLocaleString()}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-primary/10 via-primary/5 to-background border-primary/20 hover:shadow-lg transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                  <MessageSquare className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-sm mb-1">Have questions?</p>
                  <p className="text-xs text-muted-foreground mb-3">
                    Use our AI assistant to help you understand this record.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="w-full border-primary/20 hover:bg-primary hover:text-primary-foreground"
                  >
                    <Link href={`/patient/ask?context=${noteId}`}>
                      Ask AI
                      <Sparkles className="w-3 h-3 ml-2" />
                    </Link>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
