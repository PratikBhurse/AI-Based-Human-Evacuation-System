import { NextResponse } from "next/server"
import { getLiveState, updateSensorReading } from "@/lib/live-state"

/**
 * GET /api/sensors
 * Returns the full current live sensor state.
 * Used by the dashboard to poll for real-time updates.
 */
export async function GET() {
  const state = getLiveState()
  return NextResponse.json(state)
}

/**
 * POST /api/sensors
 * Called by physical hardware sensors (ESP32, Arduino, Raspberry Pi etc.)
 * 
 * Required header: x-api-key: <SENSOR_API_KEY env var>
 * 
 * Body (JSON):
 * {
 *   "sensorId": "s1",          // must match a sensor id in your building layout
 *   "type": "smoke",           // smoke | temperature | gas | flame
 *   "value": 450,              // numeric reading
 *   "zone": "Conference Room A"
 * }
 */
export async function POST(req: Request) {
  // Authenticate the hardware sensor using an API key
  const apiKey = req.headers.get("x-api-key")
  const expectedKey = process.env.SENSOR_API_KEY || "sensor-secret-key"

  if (apiKey !== expectedKey) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { sensorId, type, value, zone } = body

    if (!sensorId || value === undefined || !type) {
      return NextResponse.json(
        { error: "sensorId, type, and value are required" },
        { status: 400 }
      )
    }

    const updated = updateSensorReading({ sensorId, type, value, zone })
    return NextResponse.json({ success: true, sensor: updated })
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
  }
}
