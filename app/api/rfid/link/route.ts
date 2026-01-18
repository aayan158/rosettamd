import { getSupabaseServerClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function POST(request: Request) {
  try {
    const { patientId, rfid }: { patientId: string; rfid: string } = await request.json()

    if (!patientId || !rfid) {
      return NextResponse.json(
        { error: "patientId and rfid are required" },
        { status: 400 }
      )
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

    // Check if RFID is already linked to another patient
    const { data: existingPatients } = await supabase
      .from("patients")
      .select("id, full_name")
      .eq("rfid_wristband_id", rfid)
      .neq("id", patientId)
      .limit(1)

    const existingPatient = existingPatients && existingPatients.length > 0 ? existingPatients[0] : null

    if (existingPatient) {
      return NextResponse.json(
        {
          error: `RFID card is already linked to ${existingPatient.full_name}`,
          existingPatient: existingPatient,
        },
        { status: 409 }
      )
    }

    // Update patient with RFID (normalize to uppercase)
    const normalizedRfid = rfid.toUpperCase().trim()
    
    console.log("Linking RFID:", normalizedRfid, "to patient:", patientId)
    
    const { data: updatedPatients, error: updateError } = await supabase
      .from("patients")
      .update({ rfid_wristband_id: normalizedRfid })
      .eq("id", patientId)
      .select("id, full_name, rfid_wristband_id")

    if (updateError) {
      console.error("Error updating patient:", updateError)
      return NextResponse.json(
        { 
          error: updateError.message || "Failed to update patient",
          details: updateError.code === "42501" ? "Permission denied. Please run scripts/010_add_doctor_update_patient_policy.sql in Supabase." : updateError.message
        },
        { status: 500 }
      )
    }

    const updatedPatient = updatedPatients && updatedPatients.length > 0 ? updatedPatients[0] : null

    if (!updatedPatient) {
      return NextResponse.json(
        { error: "Failed to update patient - no patient returned" },
        { status: 500 }
      )
    }

    return NextResponse.json(
      {
        success: true,
        patient: updatedPatient,
        message: "RFID card linked successfully",
      },
      { status: 200 }
    )
  } catch (error: any) {
    console.error("RFID link error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to link RFID card" },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const patientId = searchParams.get("patientId")

    if (!patientId) {
      return NextResponse.json({ error: "patientId is required" }, { status: 400 })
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

    // Remove RFID link
    const { error: updateError } = await supabase
      .from("patients")
      .update({ rfid_wristband_id: null })
      .eq("id", patientId)

    if (updateError) {
      throw updateError
    }

    return NextResponse.json({ success: true, message: "RFID card unlinked successfully" }, { status: 200 })
  } catch (error: any) {
    console.error("RFID unlink error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to unlink RFID card" },
      { status: 500 }
    )
  }
}
