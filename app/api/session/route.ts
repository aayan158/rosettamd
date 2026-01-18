import { NextResponse } from "next/server"
import { getSupabaseServerClient, getSupabaseServiceRoleClient } from "@/lib/supabase/server"

export const maxDuration = 30

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { event, session, patient: rfidUid } = body

    if (!event || !session || !rfidUid) {
      return NextResponse.json(
        { error: "Missing required fields: event, session, and patient (RFID UID) are required" },
        { status: 400 }
      )
    }

    if (event !== "START" && event !== "STOP") {
      return NextResponse.json(
        { error: "Invalid event. Must be 'START' or 'STOP'" },
        { status: 400 }
      )
    }

    // Use service role client to bypass RLS for RFID lookup
    const supabase = getSupabaseServiceRoleClient()

    // Normalize RFID UID (uppercase, trim whitespace)
    const normalizedRfid = rfidUid.toUpperCase().trim()
    
    console.log("Looking up patient for RFID:", normalizedRfid)

    // Look up patient by RFID (bypasses RLS with service role)
    const { data: patients, error: patientError } = await supabase
      .from("patients")
      .select("id, full_name, email")
      .eq("rfid_wristband_id", normalizedRfid)
      .limit(1)

    // Check if patient was found
    if (patientError) {
      console.error("Error looking up patient:", patientError)
      return NextResponse.json(
        {
          success: false,
          error: "Database error while looking up patient",
          rfid: normalizedRfid,
          details: patientError.message,
        },
        { status: 500 }
      )
    }

    const patient = patients && patients.length > 0 ? patients[0] : null

    if (!patient) {
      // Debug: Check what RFIDs exist in database (use service role to bypass RLS)
      const { data: allPatients, error: debugError } = await supabase
        .from("patients")
        .select("id, full_name, rfid_wristband_id")
        .not("rfid_wristband_id", "is", null)
        .limit(10)
      
      console.log("Patient not found for RFID:", normalizedRfid)
      console.log("Debug query error:", debugError)
      console.log("Available RFIDs in database:", allPatients?.map(p => ({ id: p.id, name: p.full_name, rfid: p.rfid_wristband_id })))
      
      return NextResponse.json(
        {
          success: false,
          error: "Patient not found for this RFID card",
          rfid: normalizedRfid,
          message: "This RFID card is not linked to any patient. Please link it in the admin panel first.",
        },
        { status: 404 }
      )
    }

    console.log("✅ Patient found:", patient.full_name, "for RFID:", normalizedRfid)

    if (event === "START") {
      // Create or get existing session
      const { data: existingSessions, error: existingError } = await supabase
        .from("recording_sessions")
        .select("*")
        .eq("session_id", session)
        .limit(1)

      const existingSession = existingSessions && existingSessions.length > 0 ? existingSessions[0] : null

      if (existingSession) {
        // Session already exists, return it
        return NextResponse.json({
          success: true,
          session_id: existingSession.id,
          session_id_text: existingSession.session_id,
          patient_id: existingSession.patient_id,
          appointment_id: existingSession.appointment_id,
          status: existingSession.status,
        })
      }

      // Find or create an appointment for this patient
      // Get the most recent doctor who has appointments with this patient
      const { data: appointments } = await supabase
        .from("appointments")
        .select("id, doctor_id")
        .eq("patient_id", patient.id)
        .order("appointment_date", { ascending: false })
        .limit(1)
      
      const recentAppointment = appointments && appointments.length > 0 ? appointments[0] : null

      let appointmentId = recentAppointment?.id || null

      // If no appointment exists, we'll create one later when the recording is complete
      // For now, just create the session

      // Create new session (use service role for insert to bypass RLS)
      const { data: newSessions, error: sessionError } = await supabase
        .from("recording_sessions")
        .insert({
          session_id: session,
          patient_id: patient.id,
          rfid_uid: normalizedRfid,
          appointment_id: appointmentId,
          status: "recording",
        })
        .select()

      const newSession = newSessions && newSessions.length > 0 ? newSessions[0] : null

      if (sessionError || !newSession) {
        console.error("Error creating session:", sessionError)
        return NextResponse.json(
          { success: false, error: "Failed to create session", details: sessionError?.message || "No session created" },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        session_id: newSession.id,
        session_id_text: newSession.session_id,
        patient_id: newSession.patient_id,
        patient_name: patient.full_name,
        appointment_id: newSession.appointment_id,
        status: newSession.status,
        message: "Patient checked in successfully",
      })
    } else if (event === "STOP") {
      // Update session status to uploading
      const { data: updatedSessions, error: updateError } = await supabase
        .from("recording_sessions")
        .update({
          status: "uploading",
          updated_at: new Date().toISOString(),
        })
        .eq("session_id", session)
        .select()

      const updatedSession = updatedSessions && updatedSessions.length > 0 ? updatedSessions[0] : null

      if (updateError || !updatedSession) {
        return NextResponse.json(
          {
            success: false,
            error: "Session not found or failed to update",
            session_id: session,
          },
          { status: 404 }
        )
      }

      return NextResponse.json({
        success: true,
        session_id: updatedSession.id,
        session_id_text: updatedSession.session_id,
        patient_id: updatedSession.patient_id,
        appointment_id: updatedSession.appointment_id,
        status: updatedSession.status,
        message: "Recording stopped, ready for upload",
      })
    }
  } catch (error: any) {
    console.error("Session API error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || "An unexpected error occurred",
      },
      { status: 500 }
    )
  }
}
