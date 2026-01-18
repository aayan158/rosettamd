"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft, Loader2, Save } from "lucide-react"
import Link from "next/link"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface Note {
  id: string
  appointment_id: string
  patient_summary: string | null
  draft_notes: string | null
  soap_subjective: string | null
  soap_objective: string | null
  soap_assessment: string | null
  soap_plan: string | null
  status: string
  transcript: string | null
}

interface Appointment {
  patient_id: string
  patients: {
    full_name: string
    email: string
  } | null
}

function EditNoteForm() {
  const params = useParams()
  const noteId = params.id as string
  const router = useRouter()

  const [note, setNote] = useState<Note | null>(null)
  const [patientSummary, setPatientSummary] = useState("")
  const [draftNotes, setDraftNotes] = useState("")
  const [soapSubjective, setSoapSubjective] = useState("")
  const [soapObjective, setSoapObjective] = useState("")
  const [soapAssessment, setSoapAssessment] = useState("")
  const [soapPlan, setSoapPlan] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchNote = async () => {
      try {
        const supabase = getSupabaseBrowserClient()
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
          setError("You must be logged in")
          setLoading(false)
          return
        }

        const { data: noteData, error: noteError } = await supabase
          .from("clinical_notes")
          .select("*, appointments(doctor_id, patient_id, patients(full_name, email))")
          .eq("id", noteId)
          .single()

        if (noteError || !noteData) {
          setError("Note not found")
          setLoading(false)
          return
        }

        // Verify the note belongs to this doctor
        const appointment = noteData.appointments as { doctor_id: string } | null
        if (!appointment || appointment.doctor_id !== user.id) {
          setError("You don't have permission to edit this note")
          setLoading(false)
          return
        }

        // If transcript is not in the note, try to get it from recording_sessions
        let transcript = noteData.transcript || null
        if (!transcript && noteData.appointment_id) {
          const { data: recordingSessions } = await supabase
            .from("recording_sessions")
            .select("transcript")
            .eq("appointment_id", noteData.appointment_id)
            .not("transcript", "is", null)
            .order("updated_at", { ascending: false })
            .limit(1)
          
          if (recordingSessions && recordingSessions.length > 0 && recordingSessions[0].transcript) {
            transcript = recordingSessions[0].transcript
          }
        }

        setNote({ ...noteData, transcript } as Note)
        setPatientSummary(noteData.patient_summary || "")
        setDraftNotes(noteData.draft_notes || "")
        setSoapSubjective(noteData.soap_subjective || "")
        setSoapObjective(noteData.soap_objective || "")
        setSoapAssessment(noteData.soap_assessment || "")
        setSoapPlan(noteData.soap_plan || "")
      } catch (err: any) {
        setError(err.message || "Failed to load note")
      } finally {
        setLoading(false)
      }
    }

    if (noteId) {
      fetchNote()
    }
  }, [noteId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSaving(true)

    try {
      const response = await fetch(`/api/doctor/notes/${noteId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_summary: patientSummary || null,
          draft_notes: draftNotes || null,
          soap_subjective: soapSubjective || null,
          soap_objective: soapObjective || null,
          soap_assessment: soapAssessment || null,
          soap_plan: soapPlan || null,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to update note")
      }

      router.push(`/doctor/notes/${noteId}`)
      router.refresh()
    } catch (err: any) {
      setError(err.message || "Failed to update note")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error && !note) {
    return (
      <div className="p-8">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <Button asChild className="mt-4">
          <Link href="/doctor/notes">Back to Notes</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <Link href={`/doctor/notes/${noteId}`} className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="w-4 h-4" />
          Back to Note
        </Link>
        <h1 className="text-3xl font-bold">Edit Clinical Note</h1>
        <p className="text-muted-foreground mt-1">Update the clinical note details</p>
      </div>

      <Card className="max-w-4xl">
        <CardHeader>
          <CardTitle>Note Details</CardTitle>
          <CardDescription>Edit the clinical note information</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {note?.transcript && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  <span>📝</span>
                  Transcription Reference
                </h3>
                <p className="text-xs text-muted-foreground mb-2">Original audio transcription for reference:</p>
                <div className="bg-white rounded p-3 max-h-48 overflow-y-auto">
                  <p className="text-sm whitespace-pre-wrap">{note.transcript}</p>
                </div>
              </div>
            )}

            <Tabs defaultValue="summary" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="summary">Summary</TabsTrigger>
                <TabsTrigger value="draft">Draft Notes</TabsTrigger>
                <TabsTrigger value="soap">SOAP</TabsTrigger>
              </TabsList>

              <TabsContent value="summary" className="mt-4 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="patientSummary">Patient Summary</Label>
                  <Textarea
                    id="patientSummary"
                    placeholder="Summarize the patient's overall condition, history, and key findings."
                    value={patientSummary}
                    onChange={(e) => setPatientSummary(e.target.value)}
                    rows={6}
                  />
                </div>
              </TabsContent>

              <TabsContent value="draft" className="mt-4 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="draftNotes">Draft Notes (Internal)</Label>
                  <Textarea
                    id="draftNotes"
                    placeholder="Enter detailed internal draft notes here..."
                    value={draftNotes}
                    onChange={(e) => setDraftNotes(e.target.value)}
                    rows={12}
                  />
                </div>
              </TabsContent>

              <TabsContent value="soap" className="mt-4 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="soapSubjective">SOAP: Subjective</Label>
                  <Textarea
                    id="soapSubjective"
                    placeholder="Patient's chief complaint and history of present illness"
                    value={soapSubjective}
                    onChange={(e) => setSoapSubjective(e.target.value)}
                    rows={4}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="soapObjective">SOAP: Objective</Label>
                  <Textarea
                    id="soapObjective"
                    placeholder="Objective findings from examination, labs, imaging"
                    value={soapObjective}
                    onChange={(e) => setSoapObjective(e.target.value)}
                    rows={4}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="soapAssessment">SOAP: Assessment</Label>
                  <Textarea
                    id="soapAssessment"
                    placeholder="Doctor's assessment of the patient's condition"
                    value={soapAssessment}
                    onChange={(e) => setSoapAssessment(e.target.value)}
                    rows={4}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="soapPlan">SOAP: Plan</Label>
                  <Textarea
                    id="soapPlan"
                    placeholder="Treatment plan, medications, referrals, follow-up"
                    value={soapPlan}
                    onChange={(e) => setSoapPlan(e.target.value)}
                    rows={4}
                  />
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default function EditNotePage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <EditNoteForm />
    </Suspense>
  )
}
