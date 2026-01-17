import { getSupabaseServerClient } from "@/lib/supabase/server"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, Calendar } from "lucide-react"
import Link from "next/link"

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
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Appointments</h1>
          <p className="text-muted-foreground mt-1">Manage your patient appointments</p>
        </div>
        <Button asChild>
          <Link href="/doctor/appointments/new">
            <Plus className="w-4 h-4 mr-2" />
            Schedule Appointment
          </Link>
        </Button>
      </div>

      <div className="space-y-8">
        <div>
          <h2 className="text-xl font-semibold mb-4">Upcoming Appointments</h2>
          {upcomingAppointments && upcomingAppointments.length > 0 ? (
            <div className="space-y-3">
              {upcomingAppointments.map((apt) => (
                <Card key={apt.id}>
                  <CardContent className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Calendar className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{(apt.patients as { full_name: string })?.full_name}</p>
                        <p className="text-sm text-muted-foreground">{apt.reason || "General Visit"}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{new Date(apt.appointment_date).toLocaleDateString()}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(apt.appointment_date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-8">
                <p className="text-muted-foreground">No upcoming appointments</p>
              </CardContent>
            </Card>
          )}
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-4">Past Appointments</h2>
          {pastAppointments && pastAppointments.length > 0 ? (
            <div className="space-y-3">
              {pastAppointments.map((apt) => (
                <Card key={apt.id} className="opacity-75">
                  <CardContent className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center">
                        <Calendar className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-medium">{(apt.patients as { full_name: string })?.full_name}</p>
                        <p className="text-sm text-muted-foreground">{apt.reason || "General Visit"}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{new Date(apt.appointment_date).toLocaleDateString()}</p>
                      <span
                        className={`text-xs px-2 py-1 rounded-full ${
                          apt.status === "completed"
                            ? "bg-accent/20 text-accent"
                            : apt.status === "cancelled"
                              ? "bg-destructive/20 text-destructive"
                              : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {apt.status}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-8">
                <p className="text-muted-foreground">No past appointments</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
