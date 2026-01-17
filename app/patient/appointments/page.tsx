import { getSupabaseServerClient } from "@/lib/supabase/server"
import { Card, CardContent } from "@/components/ui/card"
import { Calendar, User } from "lucide-react"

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
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">My Appointments</h1>
        <p className="text-muted-foreground mt-1">View your scheduled and past appointments</p>
      </div>

      <div className="space-y-8">
        <div>
          <h2 className="text-xl font-semibold mb-4">Upcoming Appointments</h2>
          {upcomingAppointments && upcomingAppointments.length > 0 ? (
            <div className="space-y-3">
              {upcomingAppointments.map((apt) => {
                const doctor = apt.doctors as { full_name: string; specialty: string | null }
                return (
                  <Card key={apt.id}>
                    <CardContent className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Calendar className="w-6 h-6 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">Dr. {doctor?.full_name}</p>
                          <p className="text-sm text-muted-foreground">
                            {doctor?.specialty || "General Practice"} • {apt.reason || "General Visit"}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{new Date(apt.appointment_date).toLocaleDateString()}</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(apt.appointment_date).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-8">
                <Calendar className="w-12 h-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No upcoming appointments</p>
              </CardContent>
            </Card>
          )}
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-4">Past Appointments</h2>
          {pastAppointments && pastAppointments.length > 0 ? (
            <div className="space-y-3">
              {pastAppointments.map((apt) => {
                const doctor = apt.doctors as { full_name: string; specialty: string | null }
                return (
                  <Card key={apt.id} className="opacity-75">
                    <CardContent className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center">
                          <User className="w-6 h-6 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="font-medium">Dr. {doctor?.full_name}</p>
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
                )
              })}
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
