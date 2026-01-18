"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { FileText, Calendar, MessageSquare, LogOut, Home, User, Sparkles } from "lucide-react"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { useEffect, useState } from "react"

interface Patient {
  id: string
  full_name: string
  email: string
  date_of_birth: string | null
}

interface PatientSidebarProps {
  patient: Patient
}

const navItems = [
  { href: "/patient", label: "Dashboard", icon: Home },
  { href: "/patient/records", label: "My Records", icon: FileText },
  { href: "/patient/appointments", label: "Appointments", icon: Calendar },
  { href: "/patient/ask", label: "Ask AI", icon: MessageSquare },
]

export function PatientSidebar({ patient }: PatientSidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [isHovered, setIsHovered] = useState(false)

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient()
    await supabase.auth.signOut()
    router.push("/")
    router.refresh()
  }

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-card/95 backdrop-blur-sm border-r flex flex-col shadow-xl z-50">
      {/* Logo Section with Gradient */}
      <div className="p-6 border-b bg-gradient-to-br from-primary/5 to-transparent">
        <Link href="/patient" className="flex items-center gap-3 group">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
            <FileText className="w-7 h-7 text-primary-foreground" />
          </div>
          <div>
            <span className="text-xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
              RosettaMD
            </span>
            <p className="text-xs text-muted-foreground">Patient Portal</p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 overflow-y-auto">
        <ul className="space-y-2">
          {navItems.map((item, index) => {
            const isActive = pathname === item.href || (item.href !== "/patient" && pathname.startsWith(item.href))
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 group relative overflow-hidden",
                    isActive
                      ? "bg-gradient-to-r from-primary to-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground hover:translate-x-1",
                  )}
                >
                  <div
                    className={cn(
                      "absolute inset-0 bg-gradient-to-r from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300",
                      isActive && "opacity-100",
                    )}
                  />
                  <item.icon
                    className={cn(
                      "w-5 h-5 relative z-10 transition-transform duration-300",
                      isActive ? "scale-110" : "group-hover:scale-110",
                    )}
                  />
                  <span className="relative z-10">{item.label}</span>
                  {item.href === "/patient/ask" && (
                    <Sparkles className="w-3 h-3 ml-auto relative z-10 text-primary animate-pulse" />
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* User Section */}
      <div className="p-4 border-t bg-gradient-to-t from-primary/5 to-transparent">
        <div
          className="mb-4 px-4 py-3 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors duration-300 cursor-pointer group"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-md">
              <User className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate">{patient.full_name}</p>
              <p className="text-xs text-muted-foreground truncate">{patient.email}</p>
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-300 group"
          onClick={handleSignOut}
        >
          <LogOut className="w-5 h-5 mr-3 group-hover:rotate-12 transition-transform duration-300" />
          Sign Out
        </Button>
      </div>
    </aside>
  )
}
