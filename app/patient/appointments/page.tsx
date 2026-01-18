import { getSupabaseServerClient } from "@/lib/supabase/server"
import { AppointmentsPageClient } from "@/components/patient/appointments-client"

export default async function PatientAppointmentsPage() {
  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: appointments } = await supabase
    .from("appointments")
    .select("*, doctors(full_name, specialty)")
    .eq("patient_id", user!.id)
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
