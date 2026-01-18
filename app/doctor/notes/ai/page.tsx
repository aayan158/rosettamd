"use client"

import type React from "react"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft, Loader2, Sparkles, Save } from "lucide-react"
import Link from "next/link"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface Patient {
  id: string
  full_name: string
  email: string
}

interface GeneratedNote {
  patient_summary: string
  draft_notes: string
  soap_subjective: string
  soap_objective: string
  soap_assessment: string
  soap_plan: string
}

function AINoteAssistant() {
  const searchParams = useSearchParams()
  const preselectedPatient = searchParams.get("patient")
  const preselectedAppointment = searchParams.get("appointment")

  const [patients, setPatients] = useState<Patient[]>([])
  const [patientId, setPatientId] = useState(preselectedPatient || "")
  const [appointmentId, setAppointmentId] = useState(preselectedAppointment || "new")
  const [appointments, setAppointments] = useState<Array<{ id: string; appointment_date: string; reason: string | null }>>([])
  const [doctorInput, setDoctorInput] = useState("")
  const [generatedNote, setGeneratedNote] = useState<GeneratedNote | null>(null)
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    const fetchPatients = async () => {
      const supabase = getSupabaseBrowserClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        // Get patients through appointments
        const { data: appointments } = await supabase
          .from("appointments")
          .select("patient_id")
          .eq("doctor_id", user.id)

        if (appointments && appointments.length > 0) {
          const patientIds = [...new Set(appointments.map((a) => a.patient_id))]
          const { data } = await supabase
            .from("patients")
            .select("id, full_name, email")
            .in("id", patientIds)
            .order("full_name")

          if (data) {
            setPatients(data)
          }
        } else {
          // If no appointments yet, try to get all patients (RLS will filter)
          const { data } = await supabase
            .from("patients")
            .select("id, full_name, email")
            .order("full_name")

          if (data) {
            setPatients(data)
          }
        }
      }
    }

    fetchPatients()
  }, [])

  useEffect(() => {
    const fetchAppointments = async () => {
      if (!patientId) {
        setAppointments([])
        return
      }

      const supabase = getSupabaseBrowserClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        const { data } = await supabase
          .from("appointments")
          .select("id, appointment_date, reason")
          .eq("patient_id", patientId)
          .eq("doctor_id", user.id)
          .order("appointment_date", { ascending: false })
          .limit(10)

        if (data) {
          setAppointments(data)
        }
      }
    }

    fetchAppointments()
  }, [patientId])

  const handleGenerate = async () => {
    if (!patientId || !doctorInput.trim()) {
      setError("Please select a patient and provide information about the visit")
      return
    }

    setError(null)
    setGenerating(true)
    setGeneratedNote(null)

    try {
      const response = await fetch("/api/doctor/generate-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          appointmentId: appointmentId && appointmentId !== "new" ? appointmentId : null,
          doctorInput: doctorInput.trim(),
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to generate note")
      }

      const data = await response.json()
      setGeneratedNote(data)
    } catch (err: any) {
      setError(err.message || "Failed to generate note")
    } finally {
      setGenerating(false)
    }
  }

  const handleSave = async () => {
    if (!generatedNote || !patientId) {
      setError("No note to save")
      return
    }

    setError(null)
    setSaving(true)

    try {
      const supabase = getSupabaseBrowserClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        setError("You must be logged in")
        return
      }

      // If appointmentId is provided and not "new", use it. Otherwise create a new appointment
      let finalAppointmentId = appointmentId && appointmentId !== "new" ? appointmentId : null

      if (!finalAppointmentId) {
        // Create a new appointment
        const appointmentDate = new Date().toISOString()
        const { data: appointment, error: appointmentError } = await supabase
          .from("appointments")
          .insert({
            doctor_id: user.id,
            patient_id: patientId,
            appointment_date: appointmentDate,
            status: "recording_complete",
          })
          .select()
          .single()

        if (appointmentError) {
          setError(`Failed to create appointment: ${appointmentError.message}`)
          return
        }

        finalAppointmentId = appointment.id
      }

      // Create the clinical note
      const { error: insertError } = await supabase.from("clinical_notes").insert({
        appointment_id: finalAppointmentId,
        patient_summary: generatedNote.patient_summary || null,
        draft_notes: generatedNote.draft_notes || null,
        soap_subjective: generatedNote.soap_subjective || null,
        soap_objective: generatedNote.soap_objective || null,
        soap_assessment: generatedNote.soap_assessment || null,
        soap_plan: generatedNote.soap_plan || null,
        status: "draft",
      })

      if (insertError) {
        setError(insertError.message)
        return
      }

      router.push("/doctor/notes")
      router.refresh()
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <Link href="/doctor/notes" className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="w-4 h-4" />
          Back to Notes
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">AI Note Assistant</h1>
            <p className="text-muted-foreground mt-1">Generate clinical notes from your visit information</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Visit Information</CardTitle>
            <CardDescription>Provide details about the patient visit</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="patient">Patient</Label>
              <Select value={patientId} onValueChange={setPatientId} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select a patient" />
                </SelectTrigger>
                <SelectContent>
                  {patients.length === 0 ? (
                    <SelectItem value="no-patients" disabled>
                      No patients found
                    </SelectItem>
                  ) : (
                    patients.map((patient) => (
                      <SelectItem key={patient.id} value={patient.id}>
                        {patient.full_name} {patient.email ? `(${patient.email})` : ""}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {patientId && appointments.length > 0 && (
              <div className="space-y-2">
                <Label htmlFor="appointment">Appointment (Optional)</Label>
                <Select value={appointmentId} onValueChange={setAppointmentId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an appointment or leave blank for new" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">Create new appointment</SelectItem>
                    {appointments.map((apt) => (
                      <SelectItem key={apt.id} value={apt.id}>
                        {new Date(apt.appointment_date).toLocaleDateString()} - {apt.reason || "No reason"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="doctorInput">Visit Details</Label>
              <Textarea
                id="doctorInput"
                placeholder="Describe the patient visit, symptoms, examination findings, diagnosis, treatment plan, etc. Be as detailed as possible..."
                value={doctorInput}
                onChange={(e) => setDoctorInput(e.target.value)}
                rows={12}
                required
              />
              <p className="text-xs text-muted-foreground">
                Example: "Patient presents with chest pain for 2 days. BP 140/90, HR 88. EKG shows normal sinus rhythm.
                Prescribed ibuprofen 400mg TID. Follow up in 1 week."
              </p>
            </div>

            <Button onClick={handleGenerate} disabled={generating || !patientId || !doctorInput.trim()} className="w-full">
              {generating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating Note...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate Clinical Note
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Generated Note</CardTitle>
            <CardDescription>Review and edit the AI-generated note before saving</CardDescription>
          </CardHeader>
          <CardContent>
            {!generatedNote ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Sparkles className="w-12 h-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Generated notes will appear here</p>
              </div>
            ) : (
              <div className="space-y-4">
                <Tabs defaultValue="summary" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="summary">Summary</TabsTrigger>
                    <TabsTrigger value="draft">Draft Notes</TabsTrigger>
                    <TabsTrigger value="soap">SOAP</TabsTrigger>
                  </TabsList>

                  <TabsContent value="summary" className="space-y-4">
                    <div className="space-y-2">
                      <Label>Patient Summary</Label>
                      <Textarea
                        value={generatedNote.patient_summary}
                        onChange={(e) =>
                          setGeneratedNote({ ...generatedNote, patient_summary: e.target.value })
                        }
                        rows={8}
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="draft" className="space-y-4">
                    <div className="space-y-2">
                      <Label>Draft Notes</Label>
                      <Textarea
                        value={generatedNote.draft_notes}
                        onChange={(e) => setGeneratedNote({ ...generatedNote, draft_notes: e.target.value })}
                        rows={12}
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="soap" className="space-y-4">
                    <div className="space-y-2">
                      <Label>Subjective</Label>
                      <Textarea
                        value={generatedNote.soap_subjective}
                        onChange={(e) => setGeneratedNote({ ...generatedNote, soap_subjective: e.target.value })}
                        rows={4}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Objective</Label>
                      <Textarea
                        value={generatedNote.soap_objective}
                        onChange={(e) => setGeneratedNote({ ...generatedNote, soap_objective: e.target.value })}
                        rows={4}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Assessment</Label>
                      <Textarea
                        value={generatedNote.soap_assessment}
                        onChange={(e) => setGeneratedNote({ ...generatedNote, soap_assessment: e.target.value })}
                        rows={4}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Plan</Label>
                      <Textarea
                        value={generatedNote.soap_plan}
                        onChange={(e) => setGeneratedNote({ ...generatedNote, soap_plan: e.target.value })}
                        rows={4}
                      />
                    </div>
                  </TabsContent>
                </Tabs>

                <div className="flex gap-3 pt-4">
                  <Button variant="outline" onClick={() => setGeneratedNote(null)} className="flex-1">
                    Clear
                  </Button>
                  <Button onClick={handleSave} disabled={saving} className="flex-1">
                    {saving ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="mr-2 h-4 w-4" />
                        Save Note
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function AINotePage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <AINoteAssistant />
    </Suspense>
  )
}
