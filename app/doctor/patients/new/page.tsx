"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft, Loader2 } from "lucide-react"
import Link from "next/link"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"

export default function NewPatientPage() {
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [dateOfBirth, setDateOfBirth] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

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
        setError("You must be logged in to add a patient")
        return
      }

      // First, create a Supabase auth user for the patient
      // In a real app, you'd send an invitation email
      const tempPassword = Math.random().toString(36).slice(-12)

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password: tempPassword,
        options: {
          emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || `${window.location.origin}/patient`,
          data: {
            full_name: fullName,
            role: "patient",
            doctor_id: user.id,
            date_of_birth: dateOfBirth || null,
          },
        },
      })

      if (authError) {
        // If user already exists, try to link them as a patient
        if (authError.message.includes("already registered")) {
          setError("A user with this email already exists. They may need to sign up as a patient themselves.")
        } else {
          setError(authError.message)
        }
        return
      }

      if (authData.user) {
        // Create an initial appointment to establish the doctor-patient relationship
        // This ensures the patient shows up in the doctor's patient list
        const { error: appointmentError } = await supabase.from("appointments").insert({
          doctor_id: user.id,
          patient_id: authData.user.id,
          appointment_date: new Date().toISOString(), // Set to current time as placeholder
          status: "scheduled",
        })

        if (appointmentError) {
          console.error("Error creating initial appointment:", appointmentError)
          setError(`Patient created but failed to create initial appointment: ${appointmentError.message}`)
          setLoading(false)
          return
        }

        // Only navigate if everything succeeded
        window.location.href = "/doctor/patients"
      } else {
        setError("Failed to create patient account")
        setLoading(false)
      }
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
          href="/doctor/patients"
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Patients
        </Link>
        <h1 className="text-3xl font-bold">Add New Patient</h1>
        <p className="text-muted-foreground mt-1">Register a new patient to your practice</p>
      </div>

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Patient Information</CardTitle>
          <CardDescription>
            Enter the patient&apos;s basic information. They will receive an email to set up their account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                type="text"
                placeholder="John Doe"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="patient@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dob">Date of Birth</Label>
              <Input id="dob" type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} />
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add Patient
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
