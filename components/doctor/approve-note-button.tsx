"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { CheckCircle2, Loader2 } from "lucide-react"

interface ApproveNoteButtonProps {
  noteId: string
  currentStatus: string
}

export function ApproveNoteButton({ noteId, currentStatus }: ApproveNoteButtonProps) {
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const router = useRouter()

  const handleApprove = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/doctor/notes/${noteId}/approve`, {
        method: "POST",
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to approve note")
      }

      // Refresh the page to show updated status
      router.refresh()
      setOpen(false)
    } catch (error: any) {
      console.error("Error approving note:", error)
      alert(error.message || "Failed to approve note. Please try again.")
      setLoading(false)
    }
  }

  if (currentStatus === "approved") {
    return (
      <Button variant="outline" disabled>
        <CheckCircle2 className="w-4 h-4 mr-2" />
        Approved
      </Button>
    )
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="default" size="sm">
          <CheckCircle2 className="w-4 h-4 mr-2" />
          Approve Note
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Approve Clinical Note</AlertDialogTitle>
          <AlertDialogDescription>
            Once approved, this note will be visible to the patient in their portal. Are you sure you want to approve this note?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleApprove}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Approving...
              </>
            ) : (
              "Approve"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
