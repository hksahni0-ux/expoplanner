import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import Anthropic from "@anthropic-ai/sdk"

const APP_CONTEXT = `
You are an intelligent assistant built into Expo Planner — a B2B web application that helps exhibition organising companies plan and manage their expos.

The application has the following modules:
1. Platform Access — manages user credentials and access permissions for the event platform
2. Expo Dates & Location — tracks event dates, venues, and location details
3. Expo Plan Breakdown — high-level budget and planning breakdown for the expo
4. Event Listing Plan — detailed plan for listing events and sessions
5. Partners & Suppliers — manages relationships with partners and suppliers

Users are company employees with roles: Admin, Editor, or Viewer. Admins can manage users and approve access requests.

Answer the user's question helpfully and concisely. If the question is about the application, use the context above. If it's a general question, answer it directly. Keep responses clear and actionable.
`

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await req.json()
  const { query } = body as { query: string }

  if (!query?.trim()) {
    return NextResponse.json({ error: "query is required" }, { status: 400 })
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: "AI search is not configured. Please add ANTHROPIC_API_KEY to your environment." },
      { status: 503 }
    )
  }

  try {
    const client = new Anthropic({ apiKey })

    const message = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      system: APP_CONTEXT,
      messages: [{ role: "user", content: query }],
    })

    const answer = message.content[0].type === "text" ? message.content[0].text : ""
    return NextResponse.json({ answer })
  } catch (err) {
    console.error("AI search error:", err)
    return NextResponse.json({ error: "AI search failed. Please try again." }, { status: 500 })
  }
}
