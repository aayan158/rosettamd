import { getSupabaseServerClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function DELETE(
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
        { error: "You can only delete notes from your own appointments" },
        { status: 403 }
      )
    }

    // Delete the note
    const { error: deleteError } = await supabase.from("clinical_notes").delete().eq("id", id)

    if (deleteError) {
      console.error("Error deleting note:", deleteError)
      return NextResponse.json(
        { error: deleteError.message || "Failed to delete note" },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, message: "Note deleted successfully" }, { status: 200 })
  } catch (error: any) {
    console.error("Delete note API error:", error)
    return NextResponse.json(
      { error: error.message || "An unexpected error occurred" },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const {
      patient_summary,
      draft_notes,
      soap_subjective,
      soap_objective,
      soap_assessment,
      soap_plan,
      status,
    } = body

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
        { error: "You can only edit notes from your own appointments" },
        { status: 403 }
      )
    }

    // Update the note
    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (patient_summary !== undefined) updateData.patient_summary = patient_summary || null
    if (draft_notes !== undefined) updateData.draft_notes = draft_notes || null
    if (soap_subjective !== undefined) updateData.soap_subjective = soap_subjective || null
    if (soap_objective !== undefined) updateData.soap_objective = soap_objective || null
    if (soap_assessment !== undefined) updateData.soap_assessment = soap_assessment || null
    if (soap_plan !== undefined) updateData.soap_plan = soap_plan || null
    if (status !== undefined) {
      updateData.status = status
      // If approving, set approved_at
      if (status === "approved" && note.status !== "approved") {
        updateData.approved_at = new Date().toISOString()
      }
      // If un-approving, clear approved_at
      if (status !== "approved" && note.status === "approved") {
        updateData.approved_at = null
      }
    }

    const { error: updateError } = await supabase
      .from("clinical_notes")
      .update(updateData)
      .eq("id", id)

    if (updateError) {
      console.error("Error updating note:", updateError)
      return NextResponse.json(
        { error: updateError.message || "Failed to update note" },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, message: "Note updated successfully" }, { status: 200 })
  } catch (error: any) {
    console.error("Update note API error:", error)
    return NextResponse.json(
      { error: error.message || "An unexpected error occurred" },
      { status: 500 }
    )
  }
}
