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

function NewAppointmentForm() {
  const searchParams = useSearchParams()
  const preselectedPatient = searchParams.get("patient")

  const [patients, setPatients] = useState<Patient[]>([])
  const [patientId, setPatientId] = useState(preselectedPatient || "")
  const [date, setDate] = useState("")
  const [time, setTime] = useState("")
  const [reason, setReason] = useState("")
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

      const appointmentDate = new Date(`${date}T${time}`)

      const { error: insertError } = await supabase.from("appointments").insert({
        doctor_id: user.id,
        patient_id: patientId,
        appointment_date: appointmentDate.toISOString(),
        reason: reason || null,
        status: "scheduled",
      })

      if (insertError) {
        setError(insertError.message)
        return
      }

      router.push("/doctor/appointments")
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
        <Link
          href="/doctor/appointments"
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Appointments
        </Link>
        <h1 className="text-3xl font-bold">Schedule Appointment</h1>
        <p className="text-muted-foreground mt-1">Book a new appointment with a patient</p>
      </div>

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Appointment Details</CardTitle>
          <CardDescription>Fill in the appointment information</CardDescription>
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

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="time">Time</Label>
                <Input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">Reason for Visit</Label>
              <Textarea
                id="reason"
                placeholder="Brief description of the visit reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading || !patientId}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Schedule Appointment
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default function NewAppointmentPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <NewAppointmentForm />
    </Suspense>
  )
}
