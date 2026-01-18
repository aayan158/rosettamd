"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Calendar, FileText, Clock, ArrowRight, Plus, Stethoscope } from "lucide-react"
import Link from "next/link"
interface DoctorDashboardClientProps {
  doctor: any
  patientCount: number
  todayAppointments: any[]
  notesCount: number
  upcomingAppointments: any[]
}

export function DoctorDashboardClient({
  doctor,
  patientCount,
  todayAppointments,
  notesCount,
  upcomingAppointments,
}: DoctorDashboardClientProps) {
  return (
    <div className="p-8">
      {/* Hero Section with Gradient */}
      <div className="mb-12 relative">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent rounded-2xl blur-3xl -z-10" />
        <div className="relative">
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent mb-2">
            Welcome back, Dr. {doctor?.full_name?.split(" ").pop()}
          </h1>
          <p className="text-lg text-muted-foreground">Here&apos;s an overview of your practice today</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <Card className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-2 hover:border-primary/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Patients</CardTitle>
            <div className="w-10 h-10 rounded-lg bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center transition-colors">
              <Users className="h-5 w-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
              {patientCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Active patients</p>
            <div className="mt-2 h-1 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-primary/60 rounded-full transition-all duration-1000"
                style={{ width: `${Math.min((patientCount / 50) * 100, 100)}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-2 hover:border-primary/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Today&apos;s Appointments</CardTitle>
            <div className="w-10 h-10 rounded-lg bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center transition-colors">
              <Calendar className="h-5 w-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
              {todayAppointments.length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Scheduled for today</p>
            <div className="mt-2 h-1 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-primary/60 rounded-full transition-all duration-1000"
                style={{ width: `${Math.min((todayAppointments.length / 10) * 100, 100)}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-2 hover:border-primary/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Clinical Notes</CardTitle>
            <div className="w-10 h-10 rounded-lg bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center transition-colors">
              <FileText className="h-5 w-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
              {notesCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Total notes created</p>
            <div className="mt-2 h-1 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-primary/60 rounded-full transition-all duration-1000"
                style={{ width: `${Math.min((notesCount / 100) * 100, 100)}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-2 hover:border-primary/50 bg-gradient-to-br from-primary/5 to-background">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
            <div className="w-10 h-10 rounded-lg bg-primary/20 group-hover:bg-primary/30 flex items-center justify-center transition-colors">
              <Clock className="h-5 w-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
              {upcomingAppointments.length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Scheduled appointments</p>
            <div className="mt-2 flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs text-green-600 font-medium">Active</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Today's Schedule */}
        <Card className="group hover:shadow-xl transition-all duration-300">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  Today&apos;s Schedule
                </CardTitle>
                <CardDescription>Your appointments for today</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {todayAppointments && todayAppointments.length > 0 ? (
              <ul className="space-y-3">
                {todayAppointments.map((apt, index) => (
                  <li
                    key={apt.id}
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-secondary/50 to-secondary/30 rounded-xl hover:from-secondary hover:to-secondary/80 transition-all duration-300 hover:shadow-md"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
                        <Stethoscope className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold">{(apt.patients as { full_name: string })?.full_name}</p>
                        <p className="text-sm text-muted-foreground">{apt.reason || "General Visit"}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">
                        {new Date(apt.appointment_date).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                      <span
                        className={`text-xs px-2 py-1 rounded-full font-medium ${
                          apt.status === "completed"
                            ? "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400"
                            : apt.status === "cancelled"
                              ? "bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400"
                              : "bg-primary/20 text-primary"
                        }`}
                      >
                        {apt.status}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
                  <Calendar className="w-8 h-8 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground">No appointments scheduled for today</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="group hover:shadow-xl transition-all duration-300">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" />
                  Quick Actions
                </CardTitle>
                <CardDescription>Common tasks at a glance</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              <Link
                href="/doctor/appointments/new"
                className="flex items-center gap-4 p-4 bg-gradient-to-r from-secondary/50 to-secondary/30 rounded-xl hover:from-secondary hover:to-secondary/80 transition-all duration-300 hover:shadow-md group"
              >
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg">
                  <Calendar className="w-7 h-7 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-lg mb-1">Schedule Appointment</p>
                  <p className="text-sm text-muted-foreground">Book a new appointment</p>
                </div>
                <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
              </Link>
              <Link
                href="/doctor/notes/new"
                className="flex items-center gap-4 p-4 bg-gradient-to-r from-secondary/50 to-secondary/30 rounded-xl hover:from-secondary hover:to-secondary/80 transition-all duration-300 hover:shadow-md group"
              >
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg">
                  <FileText className="w-7 h-7 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-lg mb-1">Create Clinical Note</p>
                  <p className="text-sm text-muted-foreground">Document patient visit</p>
                </div>
                <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
              </Link>
              <Link
                href="/doctor/notes/ai"
                className="flex items-center gap-4 p-4 bg-gradient-to-r from-primary/10 to-primary/5 rounded-xl hover:from-primary/20 hover:to-primary/10 transition-all duration-300 hover:shadow-md group border border-primary/20"
              >
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/30 to-primary/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg">
                  <Stethoscope className="w-7 h-7 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-lg mb-1">AI Note Assistant</p>
                  <p className="text-sm text-muted-foreground">Generate notes with AI</p>
                </div>
                <ArrowRight className="w-5 h-5 text-primary group-hover:translate-x-1 transition-all" />
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
