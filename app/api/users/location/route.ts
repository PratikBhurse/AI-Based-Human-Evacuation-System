import { NextResponse } from "next/server"
import { getLiveState } from "@/lib/live-state"
import { registeredUsers } from "@/lib/user-store"

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { userId, zone } = body

    if (!userId || !zone) {
      return NextResponse.json({ error: "Missing userId or zone" }, { status: 400 })
    }

    // Update their last known location in the trapped registry
    const user = registeredUsers.get(userId)
    if (user) {
      user.lastZone = zone
      user.lastPing = new Date().toISOString()
      registeredUsers.set(userId, user)
    } else {
      // Auto-register them if they don't exist
      registeredUsers.set(userId, {
        id: userId,
        name: body.name || "Unknown",
        mobile: "N/A", // Ideally they should have registered properly
        lastZone: zone,
        status: "inside",
        lastPing: new Date().toISOString()
      })
    }

    // Check if the building is in an emergency state
    const state = getLiveState()
    const isEmergency = state.zones.some((z) => z.status === "danger" || z.status === "warning")

    if (isEmergency) {
      // Provide the user with the most up-to-date guidance target.
      // In a more complex integration, calculateEvacuationPaths() could take the user's explicit `zone` 
      // as the start node, but for this prototype, we return the generalized safest escape path.
      return NextResponse.json({
        success: true,
        emergency: true,
        guidance: state.guidanceTarget
      })
    }

    return NextResponse.json({ success: true, emergency: false })
  } catch (err) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 })
  }
}
