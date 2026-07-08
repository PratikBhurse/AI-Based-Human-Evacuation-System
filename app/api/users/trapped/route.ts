import { NextResponse } from "next/server"
import { registeredUsers } from "@/lib/user-store"

export async function POST(req: Request) {
  try {
    const user = await req.json()
    if (!user.id || !user.name || !user.mobile) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    user.timestamp = new Date().toISOString()
    user.status = "inside" // default status

    registeredUsers.set(user.id, user)

    return NextResponse.json({ success: true, user })
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 })
  }
}

export async function GET() {
  const users = Array.from(registeredUsers.values())
  return NextResponse.json(users)
}
