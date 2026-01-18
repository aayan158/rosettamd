"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { User, Radio, ArrowRight } from "lucide-react"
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
    <div className="p-8 animate-in fade-in duration-500">
      <div className="mb-8 relative">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent rounded-2xl blur-3xl -z-10" />
        <div className="relative flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent mb-2">
              Patients
            </h1>
            <p className="text-lg text-muted-foreground">Select a patient who has signed up to view their records</p>
          </div>
          <Button variant="outline" asChild className="hover:shadow-lg transition-all duration-300">
            <Link href="/doctor/patients/rfid">
              <Radio className="w-4 h-4 mr-2" />
              Manage RFID Cards
            </Link>
          </Button>
        </div>
      </div>

      {loading ? (
        <Card className="max-w-2xl animate-in fade-in slide-in-from-bottom-4">
          <CardContent className="flex items-center justify-center py-12">
            <div className="flex flex-col items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 animate-pulse flex items-center justify-center">
                <User className="w-6 h-6 text-primary" />
              </div>
              <p className="text-muted-foreground">Loading patients...</p>
            </div>
          </CardContent>
        </Card>
      ) : patients.length === 0 ? (
        <Card className="max-w-2xl animate-in fade-in slide-in-from-bottom-4">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center mb-6 shadow-lg">
              <User className="w-10 h-10 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No patients found</h3>
            <p className="text-muted-foreground text-center max-w-md">
              Patients need to sign up first. Once they create an account, they will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="max-w-2xl animate-in fade-in slide-in-from-bottom-4 hover:shadow-xl transition-all duration-300 border-2 hover:border-primary/50">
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
                      <Button 
                        onClick={() => handlePatientSelect(selectedPatientId)} 
                        className="w-full bg-gradient-to-r from-primary to-primary/90 hover:shadow-lg hover:scale-105 transition-all duration-300"
                      >
                        View Patient Details
                        <ArrowRight className="w-4 h-4 ml-2" />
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
