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
import { ArrowLeft, Loader2 } from "lucide-react"
import Link from "next/link"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"

interface Patient {
  id: string
  full_name: string
  email: string
}

function NewNoteForm() {
  const searchParams = useSearchParams()
  const preselectedPatient = searchParams.get("patient")

  const [patients, setPatients] = useState<Patient[]>([])
  const [patientId, setPatientId] = useState(preselectedPatient || "")
  // Set default appointment date to now
  const [appointmentDate, setAppointmentDate] = useState(() => {
    const now = new Date()
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
    return now.toISOString().slice(0, 16)
  })
  const [patientSummary, setPatientSummary] = useState("")
  const [draftNotes, setDraftNotes] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    const fetchPatients = async () => {
      const supabase = getSupabaseBrowserClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        // Get patients through appointments (since patients table doesn't have doctor_id)
        // First get unique patient IDs from appointments
        const { data: appointments } = await supabase
          .from("appointments")
          .select("patient_id")
          .eq("doctor_id", user.id)

        if (appointments && appointments.length > 0) {
          const patientIds = [...new Set(appointments.map(a => a.patient_id))]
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const supabase = getSupabaseBrowserClient()

      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        setError("You must be logged in")
        return
      }

      if (!patientId) {
        setError("Please select a patient")
        return
      }

      // First, create an appointment for this patient
      const appointmentDateValue = appointmentDate || new Date().toISOString()
      
      const { data: appointment, error: appointmentError } = await supabase
        .from("appointments")
        .insert({
          doctor_id: user.id,
          patient_id: patientId,
          appointment_date: appointmentDateValue,
          status: "recording_complete",
        })
        .select()
        .single()

      if (appointmentError) {
        setError(`Failed to create appointment: ${appointmentError.message}`)
        return
      }

      // Then create the clinical note with the appointment_id
      const { error: insertError } = await supabase.from("clinical_notes").insert({
        appointment_id: appointment.id,
        patient_summary: patientSummary || null,
        draft_notes: draftNotes || null,
        status: "draft",
      })

      if (insertError) {
        setError(insertError.message)
        return
      }

      router.push("/doctor/notes")
      router.refresh()
    } catch (err) {
      setError("An unexpected error occurred")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <Link href="/doctor/notes" className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="w-4 h-4" />
          Back to Notes
        </Link>
        <h1 className="text-3xl font-bold">Create Clinical Note</h1>
        <p className="text-muted-foreground mt-1">Document a patient visit or observation</p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Note Details</CardTitle>
          <CardDescription>Enter the clinical note information</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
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

            <div className="space-y-2">
              <Label htmlFor="appointmentDate">Appointment Date</Label>
              <Input
                id="appointmentDate"
                type="datetime-local"
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="patientSummary">Patient Summary</Label>
              <Textarea
                id="patientSummary"
                placeholder="Enter patient summary here..."
                value={patientSummary}
                onChange={(e) => setPatientSummary(e.target.value)}
                rows={5}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="draftNotes">Draft Notes</Label>
              <Textarea
                id="draftNotes"
                placeholder="Enter detailed clinical notes here..."
                value={draftNotes}
                onChange={(e) => setDraftNotes(e.target.value)}
                rows={10}
                required
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading || !patientId || !appointmentDate || !draftNotes}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Note
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default function NewNotePage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <NewNoteForm />
    </Suspense>
  )
}
