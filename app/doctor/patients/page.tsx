"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { User, Radio } from "lucide-react"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import Link from "next/link"

interface Patient {
  id: string
  full_name: string
  email: string
  date_of_birth?: string
}

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([])
  const [selectedPatientId, setSelectedPatientId] = useState<string>("")
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const fetchPatients = async () => {
      const supabase = getSupabaseBrowserClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

      if (!user) return

      // Get all patients who have signed up (RLS policies will filter based on access)
      const { data } = await supabase
    .from("patients")
        .select("id, full_name, email, date_of_birth")
        .order("full_name")

      if (data) {
        setPatients(data)
      }
      setLoading(false)
    }

    fetchPatients()
  }, [])

  const handlePatientSelect = (patientId: string) => {
    if (patientId) {
      router.push(`/doctor/patients/${patientId}`)
    }
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Patients</h1>
            <p className="text-muted-foreground mt-1">Select a patient who has signed up to view their records</p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/doctor/patients/rfid">
              <Radio className="w-4 h-4 mr-2" />
              Manage RFID Cards
            </Link>
          </Button>
        </div>
      </div>

      {loading ? (
        <Card className="max-w-2xl">
          <CardContent className="flex items-center justify-center py-8">
            <p className="text-muted-foreground">Loading patients...</p>
              </CardContent>
            </Card>
      ) : patients.length === 0 ? (
        <Card className="max-w-2xl">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <User className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-lg font-medium mb-2">No patients found</h3>
            <p className="text-muted-foreground text-center mb-6">
              Patients need to sign up first. Once they create an account, they will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Select Patient</CardTitle>
            <CardDescription>Choose a patient from the dropdown to view their details and records</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="patient-select">Patient</Label>
                <Select value={selectedPatientId} onValueChange={handlePatientSelect}>
                  <SelectTrigger id="patient-select" className="w-full">
                    <SelectValue placeholder="Select a patient to view their records" />
                  </SelectTrigger>
                  <SelectContent>
                    {patients.map((patient) => (
                      <SelectItem key={patient.id} value={patient.id}>
                        {patient.full_name} {patient.email ? `(${patient.email})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {selectedPatientId && (
                <div className="pt-4 border-t">
                  <Button onClick={() => handlePatientSelect(selectedPatientId)} className="w-full">
                    View Patient Details
            </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
