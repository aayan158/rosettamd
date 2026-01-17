import { Suspense } from "react"
import { Loader2 } from "lucide-react"
import { AskAIChat } from "@/components/patient/ask-ai-chat"

export default function AskAIPage() {
  return (
    <div className="p-8 h-[calc(100vh-2rem)] flex flex-col">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Ask AI Assistant</h1>
        <p className="text-muted-foreground mt-1">Get help understanding your medical records and health information</p>
      </div>

      <Suspense
        fallback={
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        }
      >
        <AskAIChat />
      </Suspense>
    </div>
  )
}
