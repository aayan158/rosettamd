import { getSupabaseServerClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileText, Calendar, MessageSquare, User } from "lucide-react"
import Link from "next/link"

export default async function PatientDashboard() {
  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Get patient info
  const { data: patient } = await supabase
    .from("patients")
    .select("*, doctors(full_name, specialty)")
    .eq("id", user!.id)
    .single()

  // Get upcoming appointments
  const { data: upcomingAppointments } = await supabase
    .from("appointments")
    .select("*, doctors(full_name)")
    .eq("patient_id", user!.id)
    .gte("appointment_date", new Date().toISOString())
    .eq("status", "scheduled")
    .order("appointment_date", { ascending: true })
    .limit(3)

  // Get recent clinical notes through appointments
  const { data: patientAppointments } = await supabase
    .from("appointments")
    .select("id")
    .eq("patient_id", user!.id)

  const appointmentIds = patientAppointments?.map((apt) => apt.id) || []

  let recentNotes = null
  let notesCount = 0
  if (appointmentIds.length > 0) {
    const { data } = await supabase
      .from("clinical_notes")
      .select("*, appointments!inner(doctor_id, doctors(full_name))")
      .in("appointment_id", appointmentIds)
      .eq("status", "approved") // Only show approved notes to patients
      .order("created_at", { ascending: false })
      .limit(3)
    recentNotes = data

    const { count } = await supabase
      .from("clinical_notes")
      .select("*", { count: "exact", head: true })
      .in("appointment_id", appointmentIds)
      .eq("status", "approved") // Only count approved notes
    notesCount = count || 0
  }

  const { count: appointmentsCount } = await supabase
    .from("appointments")
    .select("*", { count: "exact", head: true })
    .eq("patient_id", user!.id)

  const doctor = patient?.doctors as { full_name: string; specialty: string | null } | null

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Welcome, {patient?.full_name?.split(" ")[0]}</h1>
        <p className="text-muted-foreground mt-1">Access your health records and appointments</p>
      </div>

      {/* Provider Info Card */}
      {doctor && (
        <Card className="mb-8 bg-primary/5 border-primary/20">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="w-7 h-7 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Your Healthcare Provider</p>
              <p className="text-lg font-semibold">Dr. {doctor.full_name}</p>
              <p className="text-sm text-muted-foreground">{doctor.specialty || "General Practice"}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-3 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Clinical Notes</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{notesCount || 0}</div>
            <p className="text-xs text-muted-foreground">Medical records on file</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Appointments</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{appointmentsCount || 0}</div>
            <p className="text-xs text-muted-foreground">Total appointments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">AI Assistant</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">24/7</div>
            <p className="text-xs text-muted-foreground">Available to answer questions</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming Appointments */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Upcoming Appointments</CardTitle>
                <CardDescription>Your scheduled visits</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/patient/appointments">View All</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {upcomingAppointments && upcomingAppointments.length > 0 ? (
              <ul className="space-y-3">
                {upcomingAppointments.map((apt) => (
                  <li key={apt.id} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                    <div>
                      <p className="font-medium">Dr. {(apt.doctors as { full_name: string })?.full_name}</p>
                      <p className="text-sm text-muted-foreground">{apt.reason || "General Visit"}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{new Date(apt.appointment_date).toLocaleDateString()}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(apt.appointment_date).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-center py-8">No upcoming appointments</p>
            )}
          </CardContent>
        </Card>

        {/* Recent Records */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Records</CardTitle>
                <CardDescription>Your latest clinical notes</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/patient/records">View All</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {recentNotes && recentNotes.length > 0 ? (
              <ul className="space-y-3">
                {recentNotes.map((note) => (
                  <li key={note.id}>
                    <Link
                      href={`/patient/records/${note.id}`}
                      className="block p-3 bg-secondary/50 rounded-lg hover:bg-secondary transition-colors"
                    >
                      <p className="font-medium">Clinical Note</p>
                      <p className="text-sm text-muted-foreground">
                        Dr. {(note.appointments as { doctors: { full_name: string } })?.doctors?.full_name || "Unknown"} •{" "}
                        {new Date(note.created_at).toLocaleDateString()}
                        {" • "}
                        <span className="capitalize">{note.status}</span>
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-center py-8">No clinical notes yet</p>
            )}
          </CardContent>
        </Card>

        {/* AI Assistant Card */}
        <Card className="lg:col-span-2 bg-primary text-primary-foreground">
          <CardContent className="flex items-center justify-between p-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-primary-foreground/10 flex items-center justify-center">
                <MessageSquare className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">Have Questions About Your Health?</h3>
                <p className="text-primary-foreground/80">
                  Ask our AI assistant about your medical records, medications, or general health questions.
                </p>
              </div>
            </div>
            <Button variant="secondary" size="lg" asChild>
              <Link href="/patient/ask">Ask AI</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
