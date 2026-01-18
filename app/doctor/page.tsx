import { getSupabaseServerClient } from "@/lib/supabase/server"
import { DoctorDashboardClient } from "@/components/doctor/dashboard-client"

export default async function DoctorDashboard() {
  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Get doctor info
  const { data: doctor } = await supabase.from("doctors").select("*").eq("id", user!.id).single()

  // Get patient count
  const { count: patientCount } = await supabase
    .from("patients")
    .select("*", { count: "exact", head: true })

  // Get today's appointments
  const today = new Date().toISOString().split("T")[0]
  const { data: todayAppointments } = await supabase
    .from("appointments")
    .select("*, patients(full_name)")
    .eq("doctor_id", user!.id)
    .gte("appointment_date", `${today}T00:00:00`)
    .lte("appointment_date", `${today}T23:59:59`)
    .order("appointment_date", { ascending: true })

  // Get recent notes count
  const { data: appointments } = await supabase
    .from("appointments")
    .select("id")
    .eq("doctor_id", user!.id)

  const appointmentIds = appointments?.map((apt) => apt.id) || []

  let notesCount = 0
  if (appointmentIds.length > 0) {
    const { count } = await supabase
      .from("clinical_notes")
      .select("*", { count: "exact", head: true })
      .in("appointment_id", appointmentIds)
    notesCount = count || 0
  }

  // Get upcoming appointments
  const { data: upcomingAppointments } = await supabase
    .from("appointments")
    .select("*, patients(full_name)")
    .eq("doctor_id", user!.id)
    .gte("appointment_date", new Date().toISOString())
    .eq("status", "scheduled")
    .order("appointment_date", { ascending: true })
    .limit(5)

  return (
    <DoctorDashboardClient
      doctor={doctor}
      patientCount={patientCount || 0}
      todayAppointments={todayAppointments || []}
      notesCount={notesCount}
      upcomingAppointments={upcomingAppointments || []}
    />
  )
}
