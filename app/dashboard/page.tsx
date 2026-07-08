"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { ShieldAlert, Navigation, SignalHigh, CheckCircle, Phone } from "lucide-react"

const DIRECTION_ICONS: Record<string, string> = {
  left: "⬅️",
  right: "➡️",
  straight: "⬆️",
  destination: "🏁",
}

export default function Dashboard() {
  const [user, setUser] = useState<any>(null)
  const [tracking, setTracking] = useState(false)
  const [emergencyData, setEmergencyData] = useState<any>(null)
  const [connectedZone, setConnectedZone] = useState("Scanning...")
  const [escaped, setEscaped] = useState(false)
  const [helpSent, setHelpSent] = useState(false)
  const router = useRouter()
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const MAIN_SERVER_URL = process.env.NEXT_PUBLIC_ADMIN_URL || (typeof window !== "undefined" ? `http://${window.location.hostname}:3000` : "http://localhost:3000")

  useEffect(() => {
    const stored = localStorage.getItem("evacUser")
    if (!stored) { router.push("/"); return }
    const u = JSON.parse(stored)
    setUser(u)
    setTracking(true)
  }, [router])

  useEffect(() => {
    if (!tracking || !user) return

    const pingLocation = async () => {
      const zones = ["Main Hall", "Corridor", "Office Wing A", "Conference Room A", "Conference Room B", "Office Wing B", "Server Room"]
      const simulatedZone = zones[Math.floor(Math.random() * zones.length)]
      setConnectedZone(simulatedZone)
      try {
        const res = await fetch(`${MAIN_SERVER_URL}/api/users/location`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({ userId: user.id, name: user.name, zone: simulatedZone, timestamp: new Date().toISOString() })
        })
        if (res.ok) {
          const data = await res.json()
          if (data?.emergency && data?.guidance && !escaped) {
            setEmergencyData(data.guidance)
          } else if (!data?.emergency) {
            setEmergencyData(null)
          }
        }
      } catch (err) { console.error("Ping failed", err) }
    }

    pingLocation()
    intervalRef.current = setInterval(pingLocation, 5000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [tracking, user, escaped, MAIN_SERVER_URL])

  async function handleEscape() {
    if (!user) return
    try {
      await fetch(`${MAIN_SERVER_URL}/api/users/escape`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id })
      })
    } catch (e) { console.error(e) }
    setEscaped(true)
    setEmergencyData(null)
    if (intervalRef.current) clearInterval(intervalRef.current)
  }

  async function handleHelp() {
    // In a real native app, this would trigger an SOS call/siren.
    // Here we mark the user as needing help on the server.
    if (!user) return
    try {
      await fetch(`${MAIN_SERVER_URL}/api/users/trapped`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...user, status: "help_needed" })
      })
    } catch (e) { console.error(e) }
    setHelpSent(true)
  }

  if (!user) return <div className="p-4 text-center">Loading...</div>

  if (escaped) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-green-50 p-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-500 text-white text-4xl shadow-lg">✓</div>
          <h1 className="text-2xl font-black text-green-800">You Are Safe!</h1>
          <p className="text-green-600">Your status has been updated. Emergency services have been notified that you escaped safely.</p>
          <button onClick={() => { localStorage.removeItem("evacUser"); router.push("/") }} className="mt-6 rounded-xl bg-gray-200 px-6 py-3 text-sm font-semibold text-gray-700">
            Exit App
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      {/* Header */}
      <header className={`px-4 py-4 ${emergencyData ? "bg-red-600 shadow-lg" : "bg-white border-b"}`}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className={`text-lg font-bold ${emergencyData ? "text-white" : "text-gray-900"}`}>EvacGuide</h1>
            <p className={`text-xs ${emergencyData ? "text-red-100" : "text-gray-500"}`}>{user.name}</p>
          </div>
          <div>
            {emergencyData ? (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-red-600 animate-pulse">
                <ShieldAlert className="h-5 w-5" />
              </div>
            ) : (
              <div className="flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                <CheckCircle className="h-4 w-4" /> Secure
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 p-4">
        {emergencyData ? (
          /* EMERGENCY ROUTE GUIDANCE SCREEN */
          <div className="flex flex-col gap-5">
            <div className="rounded-2xl bg-red-600 p-5 text-center text-white shadow-xl">
              <h2 className="mb-1 text-2xl font-black uppercase tracking-widest">Evacuate Now!</h2>
              <p className="text-sm opacity-90">You are in <strong>{connectedZone}</strong>. Follow the steps below immediately.</p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-gray-500 uppercase">
                <Navigation className="h-4 w-4 text-red-500" />
                Route to Safety → {emergencyData.exitLabel} <span className="ml-auto text-gray-400 text-xs">{emergencyData.distance}</span>
              </h3>

              <div className="flex flex-col gap-3">
                {emergencyData.steps?.map((step: any, index: number) => (
                  <div key={index} className={`flex gap-4 rounded-xl p-4 border-l-4 shadow-sm relative ${index === 0 ? "bg-red-50 border-red-500" : index === emergencyData.steps.length - 1 ? "bg-green-50 border-green-500" : "bg-gray-50 border-gray-300"}`}>
                    <div className="text-2xl flex-shrink-0 pt-0.5">
                      {DIRECTION_ICONS[step.direction] || "➡️"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-semibold text-base leading-snug ${index === 0 ? "text-red-700" : "text-gray-800"}`}>
                        {index === 0 ? "📍 You are here — " : ""}{step.instruction}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">~{step.distance} ahead</p>
                    </div>
                    <span className="absolute right-2 top-2 text-xs font-bold text-gray-400">Step {index + 1}</span>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex flex-col gap-3">
                <button
                  onClick={handleEscape}
                  className="w-full rounded-xl bg-green-500 py-4 font-bold text-white shadow-md active:bg-green-600 text-base"
                >
                  ✅ I Am Safe / Escaped
                </button>
                <button
                  onClick={handleHelp}
                  disabled={helpSent}
                  className={`w-full flex items-center justify-center gap-2 rounded-xl py-3 font-bold text-base shadow-sm border-2 transition-colors ${helpSent ? "border-gray-300 text-gray-400 bg-gray-100" : "border-red-500 text-red-600 bg-white active:bg-red-50"}`}
                >
                  <Phone className="h-5 w-5" />
                  {helpSent ? "Help Request Sent ✓" : "🆘 I Need Help — Cannot Escape"}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* IDLE TRACKING SCREEN */
          <div className="flex h-full flex-col items-center justify-center pt-16">
            <div className="relative mb-6 flex h-32 w-32 items-center justify-center rounded-full bg-emerald-50">
              <div className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-100 opacity-75"></div>
              <SignalHigh className="h-12 w-12 text-emerald-500" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">Background Tracking Active</h2>
            <p className="mt-2 max-w-[280px] text-center text-sm text-gray-500 leading-relaxed">
              You are connected to:
              <span className="font-semibold text-gray-800 block mt-1">{connectedZone}</span>
            </p>
            <p className="mt-3 text-xs text-gray-400 text-center max-w-[240px]">If an emergency occurs, full route guidance will appear on this screen automatically.</p>

            <button
              onClick={() => { localStorage.removeItem("evacUser"); router.push("/") }}
              className="mt-10 text-sm text-gray-400 underline decoration-gray-300 underline-offset-4"
            >
              Sign Out
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
