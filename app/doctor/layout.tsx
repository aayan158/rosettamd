import type React from "react"
import { redirect } from "next/navigation"
import { getSupabaseServerClient } from "@/lib/supabase/server"
import { DoctorSidebar } from "@/components/doctor/sidebar"

export default async function DoctorLayout({ children }: { children: React.ReactNode }) {
  const supabase = await getSupabaseServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Verify user is a doctor
  const { data: doctor } = await supabase.from("doctors").select("*").eq("id", user.id).single()

  if (!doctor) {
    redirect("/patient")
  }

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-background via-background to-primary/5">
      <DoctorSidebar doctor={doctor} />
      <main className="flex-1 ml-64 overflow-x-hidden">{children}</main>
    </div>
  )
}
