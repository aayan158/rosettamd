"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, Calendar, Clock, User, CheckCircle2, Stethoscope } from "lucide-react"
import Link from "next/link"

interface AppointmentsPageClientProps {
  upcomingAppointments: any[]
  pastAppointments: any[]
}

export function AppointmentsPageClient({ upcomingAppointments, pastAppointments }: AppointmentsPageClientProps) {
  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8 relative">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent rounded-2xl blur-3xl -z-10" />
        <div className="relative flex-1 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent mb-2">
              Appointments
            </h1>
            <p className="text-lg text-muted-foreground">Manage your patient appointments</p>
          </div>
          <Button 
            asChild 
            className="bg-gradient-to-r from-primary to-primary/90 hover:shadow-xl hover:scale-105 transition-all duration-300"
          >
            <Link href="/doctor/appointments/new">
              <Plus className="w-4 h-4 mr-2" />
              Schedule Appointment
            </Link>
          </Button>
        </div>
      </div>

      <div className="space-y-12">
        {/* Upcoming Appointments */}
        <div>
          <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
            <Clock className="w-6 h-6 text-primary" />
            Upcoming Appointments
          </h2>
          {upcomingAppointments && upcomingAppointments.length > 0 ? (
            <div className="space-y-4">
              {upcomingAppointments.map((apt, index) => (
                <Card
                  key={apt.id}
                  className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-2 hover:border-primary/50"
                >
                  <CardContent className="flex items-center justify-between p-6">
                    <div className="flex items-center gap-6">
                      <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg">
                        <Calendar className="w-8 h-8 text-primary" />
                      </div>
                      <div>
                        <p className="text-lg font-semibold mb-1">{(apt.patients as { full_name: string })?.full_name}</p>
                        <p className="text-sm text-muted-foreground">{apt.reason || "General Visit"}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold mb-1">
                        {new Date(apt.appointment_date).toLocaleDateString()}
                      </p>
                      <p className="text-sm text-muted-foreground flex items-center gap-1 justify-end">
                        <Clock className="w-3 h-3" />
                        {new Date(apt.appointment_date).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
                  <Calendar className="w-8 h-8 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground">No upcoming appointments</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Past Appointments */}
        <div>
          <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-muted-foreground" />
            Past Appointments
          </h2>
          {pastAppointments && pastAppointments.length > 0 ? (
            <div className="space-y-4">
              {pastAppointments.map((apt, index) => {
                const statusColors = {
                  completed: "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400",
                  cancelled: "bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400",
                  scheduled: "bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
                }
                return (
                  <Card
                    key={apt.id}
                    className="group hover:shadow-lg transition-all duration-300 opacity-75 hover:opacity-100 border hover:border-primary/30"
                  >
                    <CardContent className="flex items-center justify-between p-6">
                      <div className="flex items-center gap-6">
                        <div className="w-16 h-16 rounded-xl bg-secondary flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                          <User className="w-8 h-8 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="text-lg font-semibold mb-1">{(apt.patients as { full_name: string })?.full_name}</p>
                          <p className="text-sm text-muted-foreground">{apt.reason || "General Visit"}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold mb-1">
                          {new Date(apt.appointment_date).toLocaleDateString()}
                        </p>
                        <span
                          className={`text-xs px-3 py-1 rounded-full font-medium ${
                            statusColors[apt.status as keyof typeof statusColors] || "bg-secondary text-muted-foreground"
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
              <CardContent className="flex flex-col items-center justify-center py-12">
                <p className="text-muted-foreground">No past appointments</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
