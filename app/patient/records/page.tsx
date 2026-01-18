import { getSupabaseServerClient } from "@/lib/supabase/server"
import { RecordsPageClient } from "@/components/patient/records-client"

export default async function RecordsPage() {
  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Get notes through appointments
  const { data: patientAppointments } = await supabase
    .from("appointments")
    .select("id")
    .eq("patient_id", user!.id)

  const appointmentIds = patientAppointments?.map((apt) => apt.id) || []

  let notes = null
  if (appointmentIds.length > 0) {
    const { data } = await supabase
      .from("clinical_notes")
      .select("*, appointments!inner(doctor_id, doctors(full_name, specialty))")
      .in("appointment_id", appointmentIds)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
    notes = data
  }

  return <RecordsPageClient notes={notes || []} />
}
