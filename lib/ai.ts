import { groq } from "@ai-sdk/groq"

// LLM used for SOAP note generation and the patient assistant.
// Override with GROQ_MODEL in .env.local.
export const llm = groq(process.env.GROQ_MODEL || "llama-3.1-8b-instant")
