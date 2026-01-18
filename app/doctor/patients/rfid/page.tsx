"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft, Loader2, Radio, CheckCircle2 } from "lucide-react"
import Link from "next/link"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"

interface Patient {
  id: string
  full_name: string
  email: string
  rfid_wristband_id: string | null
}

export default function RFIDLinkPage() {
  const [patients, setPatients] = useState<Patient[]>([])
  const [selectedPatientId, setSelectedPatientId] = useState("")
  const [rfidInput, setRfidInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    const fetchPatients = async () => {
      const supabase = getSupabaseBrowserClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) return

      // Get all patients
      const { data } = await supabase
        .from("patients")
        .select("id, full_name, email, rfid_wristband_id")
        .order("full_name")

      if (data) {
        setPatients(data)
      }
    }

    fetchPatients()
  }, [])

  const handleLinkRFID = async () => {
    if (!selectedPatientId || !rfidInput.trim()) {
      setError("Please select a patient and enter an RFID UID")
      return
    }

    setError(null)
    setSuccess(null)
    setLoading(true)

    try {
      const response = await fetch("/api/rfid/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: selectedPatientId,
          rfid: rfidInput.trim().toUpperCase(),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to link RFID card")
      }

      setSuccess(`RFID card successfully linked to ${data.patient.full_name}`)
      setRfidInput("")
      setSelectedPatientId("")

      // Refresh patient list
      const supabase = getSupabaseBrowserClient()
      const { data: updatedPatients } = await supabase
        .from("patients")
        .select("id, full_name, email, rfid_wristband_id")
        .order("full_name")

      if (updatedPatients) {
        setPatients(updatedPatients)
      }
    } catch (err: any) {
      setError(err.message || "Failed to link RFID card")
    } finally {
      setLoading(false)
    }
  }

  const handleUnlinkRFID = async (patientId: string) => {
    if (!confirm("Are you sure you want to unlink this RFID card?")) {
      return
    }

    setError(null)
    setSuccess(null)
    setLoading(true)

    try {
      const response = await fetch(`/api/rfid/link?patientId=${patientId}`, {
        method: "DELETE",
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to unlink RFID card")
      }

      setSuccess("RFID card unlinked successfully")

      // Refresh patient list
      const supabase = getSupabaseBrowserClient()
      const { data: updatedPatients } = await supabase
        .from("patients")
        .select("id, full_name, email, rfid_wristband_id")
        .order("full_name")

      if (updatedPatients) {
        setPatients(updatedPatients)
      }
    } catch (err: any) {
      setError(err.message || "Failed to unlink RFID card")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <Link href="/doctor/patients" className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="w-4 h-4" />
          Back to Patients
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Radio className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Link RFID Cards</h1>
            <p className="text-muted-foreground mt-1">Associate RFID wristband cards with patients</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Link New RFID Card</CardTitle>
            <CardDescription>Associate an RFID card with a patient</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {success && (
              <Alert className="border-green-500 bg-green-50">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">{success}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="rfid">RFID UID</Label>
              <Input
                id="rfid"
                placeholder="Enter RFID UID (e.g., A1B2C3D4)"
                value={rfidInput}
                onChange={(e) => setRfidInput(e.target.value.toUpperCase())}
              />
              <p className="text-xs text-muted-foreground">
                Scan or enter the RFID card UID from your ESP32 device
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="patient">Patient</Label>
              <Select value={selectedPatientId} onValueChange={setSelectedPatientId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a patient" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map((patient) => (
                    <SelectItem key={patient.id} value={patient.id}>
                      {patient.full_name} {patient.email ? `(${patient.email})` : ""}
                      {patient.rfid_wristband_id && " [Already has RFID]"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button onClick={handleLinkRFID} disabled={loading || !selectedPatientId || !rfidInput.trim()} className="w-full">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Linking...
                </>
              ) : (
                <>
                  <Radio className="mr-2 h-4 w-4" />
                  Link RFID Card
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Current RFID Links</CardTitle>
            <CardDescription>View and manage existing RFID card associations</CardDescription>
          </CardHeader>
          <CardContent>
            {patients.filter((p) => p.rfid_wristband_id).length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Radio className="w-12 h-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No RFID cards linked yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {patients
                  .filter((p) => p.rfid_wristband_id)
                  .map((patient) => (
                    <div key={patient.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium">{patient.full_name}</p>
                        <p className="text-sm text-muted-foreground">RFID: {patient.rfid_wristband_id}</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleUnlinkRFID(patient.id)}
                        disabled={loading}
                      >
                        Unlink
                      </Button>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
