import { getSupabaseServerClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileText, Calendar, MessageSquare, User, Sparkles, TrendingUp } from "lucide-react"
import Link from "next/link"
import { PatientDashboardClient } from "@/components/patient/dashboard-client"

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
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(3)
    recentNotes = data

    const { count } = await supabase
      .from("clinical_notes")
      .select("*", { count: "exact", head: true })
      .in("appointment_id", appointmentIds)
      .eq("status", "approved")
    notesCount = count || 0
  }

  const { count: appointmentsCount } = await supabase
    .from("appointments")
    .select("*", { count: "exact", head: true })
    .eq("patient_id", user!.id)

  const doctor = patient?.doctors as { full_name: string; specialty: string | null } | null

  return (
    <PatientDashboardClient
      patient={patient}
      doctor={doctor}
      upcomingAppointments={upcomingAppointments || []}
      recentNotes={recentNotes || []}
      notesCount={notesCount}
      appointmentsCount={appointmentsCount || 0}
    />
  )
}
