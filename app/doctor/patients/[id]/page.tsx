import { getSupabaseServerClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowLeft, User, FileText, Calendar, Plus, Sparkles, Radio } from "lucide-react"
import Link from "next/link"

export default async function PatientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Get patient
  const { data: patient } = await supabase.from("patients").select("*").eq("id", id).single()

  if (!patient) {
    notFound()
  }

  // Get patient's appointments with this doctor
  const { data: appointments } = await supabase
    .from("appointments")
    .select("*")
    .eq("patient_id", id)
    .eq("doctor_id", user!.id)
    .order("appointment_date", { ascending: false })
    .limit(10)

  // Get patient's clinical notes through appointments
  // First get appointment IDs for this patient and doctor
  const { data: patientAppointments } = await supabase
    .from("appointments")
    .select("id")
    .eq("patient_id", id)
    .eq("doctor_id", user!.id)

  const appointmentIds = patientAppointments?.map((apt) => apt.id) || []

  const { data: notes } =
    appointmentIds.length > 0
      ? await supabase
          .from("clinical_notes")
          .select("*")
          .in("appointment_id", appointmentIds)
    .order("created_at", { ascending: false })
    .limit(10)
      : { data: null }

  return (
    <div className="p-8 animate-in fade-in duration-500">
      <div className="mb-8">
        <Link
          href="/doctor/patients"
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 group transition-colors duration-300"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Patients
        </Link>

        <div className="flex items-start justify-between relative">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent rounded-2xl blur-3xl -z-10" />
          <div className="relative flex items-center gap-6">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center shadow-lg">
              <User className="w-10 h-10 text-primary" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent mb-2">
                {patient.full_name}
              </h1>
              <p className="text-lg text-muted-foreground">
                {patient.email} {patient.date_of_birth && `• DOB: ${patient.date_of_birth}`}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href={`/doctor/appointments/new?patient=${id}`}>
                <Calendar className="w-4 h-4 mr-2" />
                Schedule Appointment
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href={`/doctor/notes/ai?patient=${id}`}>
                <Sparkles className="w-4 h-4 mr-2" />
                AI Note Assistant
              </Link>
            </Button>
            <Button asChild>
              <Link href={`/doctor/notes/new?patient=${id}`}>
                <FileText className="w-4 h-4 mr-2" />
                Add Note
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="notes">Clinical Notes</TabsTrigger>
          <TabsTrigger value="appointments">Appointments</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Patient Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Full Name</p>
                  <p className="font-medium">{patient.full_name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{patient.email}</p>
                </div>
                {patient.date_of_birth && (
                  <div>
                    <p className="text-sm text-muted-foreground">Date of Birth</p>
                    <p className="font-medium">{patient.date_of_birth}</p>
                  </div>
                )}
                {patient.phone_number && (
                  <div>
                    <p className="text-sm text-muted-foreground">Phone Number</p>
                    <p className="font-medium">{patient.phone_number}</p>
                  </div>
                )}
                <div>
                  <p className="text-sm text-muted-foreground">RFID Wristband ID</p>
                  <p className="font-medium">
                    {patient.rfid_wristband_id ? (
                      <span className="flex items-center gap-2">
                        <Radio className="w-4 h-4 text-primary" />
                        {patient.rfid_wristband_id}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Not linked</span>
                    )}
                  </p>
                </div>
                <Button variant="outline" asChild className="w-full">
                  <Link href="/doctor/patients/rfid">
                    <Radio className="w-4 h-4 mr-2" />
                    Manage RFID Cards
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="notes">
          {notes && notes.length > 0 ? (
            <div className="space-y-4">
              {notes.map((note) => (
                <Card key={note.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle>Clinical Note</CardTitle>
                        <CardDescription>
                          {new Date(note.created_at).toLocaleDateString()} at{" "}
                          {new Date(note.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          {" • "}
                          <span className="capitalize">{note.status}</span>
                        </CardDescription>
                      </div>
                      <Link href={`/doctor/notes/${note.id}`}>
                        <Button variant="ghost" size="sm">
                          View
                        </Button>
                      </Link>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground line-clamp-3">
                      {note.patient_summary || note.draft_notes || "No summary available"}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <FileText className="w-12 h-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No clinical notes yet</h3>
                <p className="text-muted-foreground text-center mb-4">Document this patient&apos;s visits and care</p>
                <Button asChild>
                  <Link href={`/doctor/notes/new?patient=${id}`}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create First Note
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="appointments">
          {appointments && appointments.length > 0 ? (
            <div className="space-y-4">
              {appointments.map((apt) => (
                <Card key={apt.id}>
                  <CardContent className="flex items-center justify-between p-4">
                    <div>
                      <p className="font-medium">
                        {new Date(apt.appointment_date).toLocaleDateString()} at{" "}
                        {new Date(apt.appointment_date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                      <p className="text-sm text-muted-foreground">{apt.reason || "General Visit"}</p>
                    </div>
                    <span
                      className={`text-xs px-2 py-1 rounded-full ${
                        apt.status === "completed"
                          ? "bg-accent/20 text-accent"
                          : apt.status === "cancelled"
                            ? "bg-destructive/20 text-destructive"
                            : "bg-primary/20 text-primary"
                      }`}
                    >
                      {apt.status}
                    </span>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Calendar className="w-12 h-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No appointments yet</h3>
                <p className="text-muted-foreground text-center mb-4">Schedule this patient&apos;s first visit</p>
                <Button asChild>
                  <Link href={`/doctor/appointments/new?patient=${id}`}>
                    <Plus className="w-4 h-4 mr-2" />
                    Schedule Appointment
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
