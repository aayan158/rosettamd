"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileText, Calendar, MessageSquare, User, Sparkles, TrendingUp, ArrowRight } from "lucide-react"
import Link from "next/link"
interface PatientDashboardClientProps {
  patient: any
  doctor: { full_name: string; specialty: string | null } | null
  upcomingAppointments: any[]
  recentNotes: any[]
  notesCount: number
  appointmentsCount: number
}

export function PatientDashboardClient({
  patient,
  doctor,
  upcomingAppointments,
  recentNotes,
  notesCount,
  appointmentsCount,
}: PatientDashboardClientProps) {
  return (
    <div className="p-8">
      {/* Hero Section with Gradient */}
      <div className="mb-12 relative">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent rounded-2xl blur-3xl -z-10" />
        <div className="relative">
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent mb-2">
            Welcome back, {patient?.full_name?.split(" ")[0]}
          </h1>
          <p className="text-lg text-muted-foreground">Access your health records and appointments</p>
        </div>
      </div>

      {/* Provider Info Card */}
      {doctor && (
        <Card className="mb-8 bg-gradient-to-br from-primary/10 via-primary/5 to-background border-primary/20 shadow-lg hover:shadow-xl transition-all duration-300">
          <CardContent className="flex items-center gap-6 p-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-lg transform hover:scale-110 transition-transform duration-300">
              <User className="w-8 h-8 text-primary-foreground" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-muted-foreground mb-1">Your Healthcare Provider</p>
              <p className="text-xl font-bold">Dr. {doctor.full_name}</p>
              <p className="text-sm text-muted-foreground">{doctor.specialty || "General Practice"}</p>
            </div>
            <Sparkles className="w-6 h-6 text-primary animate-pulse" />
          </CardContent>
        </Card>
      )}

      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-3 mb-8">
        <Card className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-2 hover:border-primary/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Clinical Notes</CardTitle>
            <div className="w-10 h-10 rounded-lg bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center transition-colors">
              <FileText className="h-5 w-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
              {notesCount || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Medical records on file</p>
            <div className="mt-2 h-1 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-primary/60 rounded-full transition-all duration-1000"
                style={{ width: `${Math.min((notesCount / 10) * 100, 100)}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-2 hover:border-primary/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Appointments</CardTitle>
            <div className="w-10 h-10 rounded-lg bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center transition-colors">
              <Calendar className="h-5 w-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
              {appointmentsCount || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Total appointments</p>
            <div className="mt-2 h-1 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-primary/60 rounded-full transition-all duration-1000"
                style={{ width: `${Math.min((appointmentsCount / 20) * 100, 100)}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-2 hover:border-primary/50 bg-gradient-to-br from-primary/5 to-background">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">AI Assistant</CardTitle>
            <div className="w-10 h-10 rounded-lg bg-primary/20 group-hover:bg-primary/30 flex items-center justify-center transition-colors">
              <MessageSquare className="h-5 w-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
              24/7
            </div>
            <p className="text-xs text-muted-foreground mt-1">Available to answer questions</p>
            <div className="mt-2 flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs text-green-600 font-medium">Online</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid with Stagger Animation */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming Appointments */}
        <Card className="group hover:shadow-xl transition-all duration-300">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  Upcoming Appointments
                </CardTitle>
                <CardDescription>Your scheduled visits</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild className="group-hover:translate-x-1 transition-transform">
                <Link href="/patient/appointments">
                  View All
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {upcomingAppointments && upcomingAppointments.length > 0 ? (
              <ul className="space-y-3">
                {upcomingAppointments.map((apt, index) => (
                  <li
                    key={apt.id}
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-secondary/50 to-secondary/30 rounded-xl hover:from-secondary hover:to-secondary/80 transition-all duration-300 hover:shadow-md"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
                        <Calendar className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold">Dr. {(apt.doctors as { full_name: string })?.full_name}</p>
                        <p className="text-sm text-muted-foreground">{apt.reason || "General Visit"}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{new Date(apt.appointment_date).toLocaleDateString()}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(apt.appointment_date).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
                  <Calendar className="w-8 h-8 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground">No upcoming appointments</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Records */}
        <Card className="group hover:shadow-xl transition-all duration-300">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" />
                  Recent Records
                </CardTitle>
                <CardDescription>Your latest clinical notes</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild className="group-hover:translate-x-1 transition-transform">
                <Link href="/patient/records">
                  View All
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {recentNotes && recentNotes.length > 0 ? (
              <ul className="space-y-3">
                {recentNotes.map((note, index) => (
                  <li key={note.id}>
                    <Link
                      href={`/patient/records/${note.id}`}
                      className="block p-4 bg-gradient-to-r from-secondary/50 to-secondary/30 rounded-xl hover:from-secondary hover:to-secondary/80 transition-all duration-300 hover:shadow-md group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center transition-colors">
                          <FileText className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold truncate">Clinical Note</p>
                          <p className="text-sm text-muted-foreground truncate">
                            Dr. {(note.appointments as { doctors: { full_name: string } })?.doctors?.full_name || "Unknown"} •{" "}
                            {new Date(note.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
                  <FileText className="w-8 h-8 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground">No clinical notes yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* AI Assistant Card - Full Width with Gradient */}
        <Card className="lg:col-span-2 bg-gradient-to-br from-primary via-primary/95 to-primary/90 text-primary-foreground border-0 shadow-2xl hover:shadow-primary/20 transition-all duration-500 group overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
          <CardContent className="flex items-center justify-between p-8 relative z-10">
            <div className="flex items-center gap-6">
              <div className="w-20 h-20 rounded-2xl bg-primary-foreground/10 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg">
                <MessageSquare className="w-10 h-10" />
              </div>
              <div>
                <h3 className="text-2xl font-bold mb-2">Have Questions About Your Health?</h3>
                <p className="text-primary-foreground/90 text-lg">
                  Ask our AI assistant about your medical records, medications, or general health questions.
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="lg"
              asChild
              className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
            >
              <Link href="/patient/ask" className="flex items-center gap-2">
                Ask AI
                <Sparkles className="w-5 h-5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
