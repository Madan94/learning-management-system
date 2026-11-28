import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { logWarning } from "@/lib/utils/errorHandler"

export async function POST(request: Request) {
  const { email, password, name } = await request.json()

  const supabase = await createClient()

  // Sign up the user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        name,
        user_type: "user",
      },
    },
  })

  if (authError) {
    return NextResponse.json({ error: authError.message }, { status: 400 })
  }

  if (!authData.user) {
    return NextResponse.json({ error: "Failed to create user" }, { status: 500 })
  }

  // The auth.users trigger creates the profile in the signup transaction.

  // Send welcome email notification (non-blocking)
  const nameParts = (name || "").split(" ")
  const firstName = nameParts[0] || "User"
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
    const notificationUrl = new URL("/api/send-email-notification", baseUrl).toString()
    fetch(notificationUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "welcome",
        userEmail: email,
        firstName,
      }),
    }).catch((error) => {
      logWarning("Failed to trigger welcome email", {
        component: "auth/signup/route",
        action: "POST",
        email,
        error: error?.message,
      })
    })
  } catch (urlError) {
    logWarning("Failed to construct notification URL", {
      component: "auth/signup/route",
      action: "POST",
      email,
      error: urlError instanceof Error ? urlError.message : String(urlError),
    })
  }

  return NextResponse.json({
    user: authData.user,
    session: authData.session,
  })
}

