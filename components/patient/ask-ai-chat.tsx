"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { useChat, type UIMessage } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { MessageSquare, Send, Loader2, User, Bot, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

const suggestedQuestions = [
  "What do my recent lab results mean?",
  "Can you explain my diagnosis in simple terms?",
  "What should I know about my prescribed medications?",
  "What lifestyle changes might help my condition?",
]

export function AskAIChat() {
  const searchParams = useSearchParams()
  const contextNoteId = searchParams.get("context")

  const [input, setInput] = useState("")
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: { contextNoteId },
    }),
    onError: (error) => {
      console.error("Chat error:", error)
    },
  })

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || status !== "ready") return
    sendMessage({ text: input })
    setInput("")
  }

  const handleSuggestedQuestion = (question: string) => {
    if (status !== "ready") return
    sendMessage({ text: question })
  }

  return (
    <Card className="flex-1 flex flex-col overflow-hidden">
      <CardHeader className="border-b">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Bot className="w-5 h-5 text-primary" />
          </div>
          <div>
            <CardTitle className="text-lg">RosettaMD AI Assistant</CardTitle>
            <CardDescription>Powered by AI to help you understand your health</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
        {error && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 mb-4">
            <p className="text-sm text-destructive font-medium">
              {error.message?.includes("quota") || error.message?.includes("rate limit") || error.message?.includes("exceeded")
                ? "Rate Limit Reached"
                : "Error: " + (error.message || "Something went wrong")}
            </p>
            <p className="text-xs text-destructive/80 mt-1">
              {error.message?.includes("quota") || error.message?.includes("rate limit") || error.message?.includes("exceeded")
                ? "Groq free tier is generous (14,400 requests/day). Please wait a moment and try again, or check your API key at https://console.groq.com/"
                : "Please try again or refresh the page."}
            </p>
          </div>
        )}
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-lg font-medium mb-2">How can I help you today?</h3>
            <p className="text-muted-foreground mb-6 max-w-md">
              Ask me anything about your medical records, medications, or general health questions. I&apos;m here to
              help you understand your health better.
            </p>
            <div className="grid gap-2 w-full max-w-md">
              {suggestedQuestions.map((question, index) => (
                <Button
                  key={index}
                  variant="outline"
                  className="justify-start text-left h-auto py-3 px-4 bg-transparent"
                  onClick={() => handleSuggestedQuestion(question)}
                  disabled={status !== "ready"}
                >
                  <MessageSquare className="w-4 h-4 mr-2 flex-shrink-0" />
                  <span>{question}</span>
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((message: UIMessage) => (
              <div
                key={message.id}
                className={cn("flex gap-3", message.role === "user" ? "justify-end" : "justify-start")}
              >
                {message.role === "assistant" && (
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4 text-primary" />
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[80%] rounded-lg px-4 py-3",
                    message.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary",
                  )}
                >
                  {message.parts?.map((part, index) => {
                    if (part.type === "text") {
                      return (
                        <p key={index} className="whitespace-pre-wrap leading-relaxed">
                          {part.text}
                        </p>
                      )
                    }
                    return null
                  })}
                </div>
                {message.role === "user" && (
                  <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-primary-foreground" />
                  </div>
                )}
              </div>
            ))}
            {status === "streaming" && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-primary" />
                </div>
                <div className="bg-secondary rounded-lg px-4 py-3">
                  <Loader2 className="w-4 h-4 animate-spin" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </CardContent>

      <div className="p-4 border-t">
        <form onSubmit={handleSubmit} className="flex gap-3">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your question here..."
            className="min-h-[60px] resize-none"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                handleSubmit(e)
              }
            }}
            disabled={status !== "ready"}
          />
          <Button type="submit" size="lg" className="px-6" disabled={status !== "ready" || !input.trim()}>
            {status === "streaming" || status === "submitted" ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </Button>
        </form>
        <p className="text-xs text-muted-foreground mt-2 text-center">
          This AI assistant provides general information only. Always consult your healthcare provider for medical
          advice.
        </p>
      </div>
    </Card>
  )
}
