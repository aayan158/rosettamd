import { getSupabaseServerClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import { RecordDetailClient } from "@/components/patient/record-detail-client"

export default async function RecordDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Get the note first - only approved notes are visible to patients (enforced by RLS)
  const { data: note } = await supabase
    .from("clinical_notes")
    .select("*")
    .eq("id", id)
    .eq("status", "approved")
    .single()

  if (!note) {
    notFound()
  }

  // Get the appointment and verify it belongs to this patient
  const { data: appointment } = await supabase
    .from("appointments")
    .select("doctor_id, doctors(full_name, specialty)")
    .eq("id", note.appointment_id)
    .eq("patient_id", user!.id)
    .single()

  if (!appointment) {
    notFound()
  }

  const doctor = appointment.doctors as { full_name: string; specialty: string | null }

  return <RecordDetailClient note={note} doctor={doctor} noteId={id} />
}
