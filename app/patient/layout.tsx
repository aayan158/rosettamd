import type React from "react"
import { redirect } from "next/navigation"
import { getSupabaseServerClient } from "@/lib/supabase/server"
import { PatientSidebar } from "@/components/patient/sidebar"

export default async function PatientLayout({ children }: { children: React.ReactNode }) {
  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Verify user is a patient
  const { data: patient } = await supabase.from("patients").select("*").eq("id", user.id).single()

  if (!patient) {
    // Check if they're a doctor instead
    const { data: doctor } = await supabase.from("doctors").select("id").eq("id", user.id).single()
    if (doctor) {
      redirect("/doctor")
    }
    // New user without a profile yet - create a pending state
    redirect("/auth/login")
  }

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-background via-background to-primary/5">
      <PatientSidebar patient={patient} />
      <main className="flex-1 ml-64 overflow-x-hidden">{children}</main>
    </div>
  )
}
