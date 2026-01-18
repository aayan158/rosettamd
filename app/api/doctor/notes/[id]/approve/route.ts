import { getSupabaseServerClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json({ error: "Note ID is required" }, { status: 400 })
    }

    const supabase = await getSupabaseServerClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Verify user is a doctor
    const { data: doctors } = await supabase.from("doctors").select("id").eq("id", user.id).limit(1)
    const doctor = doctors && doctors.length > 0 ? doctors[0] : null

    if (!doctor) {
      return NextResponse.json({ error: "Doctors only" }, { status: 403 })
    }

    // Get the note and verify it belongs to this doctor through the appointment
    const { data: note } = await supabase
      .from("clinical_notes")
      .select("*, appointments(doctor_id)")
      .eq("id", id)
      .single()

    if (!note) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 })
    }

    const appointment = note.appointments as { doctor_id: string } | null

    if (!appointment || appointment.doctor_id !== user.id) {
      return NextResponse.json(
        { error: "You can only approve notes from your own appointments" },
        { status: 403 }
      )
    }

    // Approve the note
    const { error: updateError } = await supabase
      .from("clinical_notes")
      .update({
        status: "approved",
        approved_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (updateError) {
      console.error("Error approving note:", updateError)
      return NextResponse.json(
        { error: updateError.message || "Failed to approve note" },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, message: "Note approved successfully" }, { status: 200 })
  } catch (error: any) {
    console.error("Approve note API error:", error)
    return NextResponse.json(
      { error: error.message || "An unexpected error occurred" },
      { status: 500 }
    )
  }
}
