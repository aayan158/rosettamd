import { getSupabaseServerClient } from "@/lib/supabase/server"
import { AppointmentsPageClient } from "@/components/doctor/appointments-client"

export default async function AppointmentsPage() {
  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: appointments } = await supabase
    .from("appointments")
    .select("*, patients(full_name, email)")
    .eq("doctor_id", user!.id)
    .order("appointment_date", { ascending: true })

  const upcomingAppointments = appointments?.filter(
    (apt) => new Date(apt.appointment_date) >= new Date() && apt.status === "scheduled",
  )

  const pastAppointments = appointments?.filter(
    (apt) => new Date(apt.appointment_date) < new Date() || apt.status !== "scheduled",
  )

  return (
    <AppointmentsPageClient
      upcomingAppointments={upcomingAppointments || []}
      pastAppointments={pastAppointments || []}
    />
  )
}
