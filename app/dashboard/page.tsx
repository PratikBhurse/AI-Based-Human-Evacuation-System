"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { ShieldAlert, Navigation, SignalHigh, CheckCircle, Phone, BellRing, Route } from "lucide-react"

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
  const [hazards, setHazards] = useState<any[]>([])
  const [normalRoute, setNormalRoute] = useState<any>(null)
  const previousEmergencyRef = useRef(false)
  const [connectedZone, setConnectedZone] = useState("Scanning...")
  const [escaped, setEscaped] = useState(false)
  const [helpSent, setHelpSent] = useState(false)
  const [pushEnabled, setPushEnabled] = useState(false)
  const [pushError, setPushError] = useState("")
  const router = useRouter()
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const MAIN_SERVER_URL = process.env.NEXT_PUBLIC_ADMIN_URL || (typeof window !== "undefined" ? `http://${window.location.hostname}:3000` : "http://localhost:3000")

  useEffect(() => {
    const stored = localStorage.getItem("evacUser")
    if (!stored) { router.push("/"); return }
    const u = JSON.parse(stored)
    setUser(u)
    setTracking(true)

    const MAIN_SERVER_URL = process.env.NEXT_PUBLIC_ADMIN_URL || `http://${window.location.hostname}:3000`
    void fetch(`${MAIN_SERVER_URL}/api/users/trapped`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(u),
    }).catch(() => undefined)
  }, [router])

  useEffect(() => {
    if (!tracking || !user) return

    const pingLocation = async () => {
      const zone = user.lastZone || "Main Hall"
      setConnectedZone(zone)
      try {
        const res = await fetch(`${MAIN_SERVER_URL}/api/users/location`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({ userId: user.id, name: user.name, zone, timestamp: new Date().toISOString() })
        })
        if (res.ok) {
          const data = await res.json()
          setHazards(data?.hazards || [])
          setNormalRoute(data?.guidance || null)
          if (data?.emergency && data?.guidance && !escaped) {
            setEmergencyData(data.guidance)
            if (!previousEmergencyRef.current && typeof window !== "undefined" && "Notification" in window) {
              if (Notification.permission === "granted") {
                new Notification("Evacuation alert", { body: "Hazard detected. Follow the route shown in EvacGuide." })
              }
            }
          } else if (!data?.emergency) {
            setEmergencyData(null)
          }
          previousEmergencyRef.current = Boolean(data?.emergency)
        }
      } catch (err) { console.error("Ping failed", err) }
    }

    pingLocation()
    intervalRef.current = setInterval(pingLocation, 5000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [tracking, user, escaped, MAIN_SERVER_URL])

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => undefined)
    }
  }, [])

  async function enablePushNotifications() {
    setPushError("")
    try {
      if (!window.isSecureContext && window.location.hostname !== "localhost") {
        throw new Error("Phone notifications require an HTTPS address.")
      }
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        throw new Error("This browser does not support push notifications.")
      }
      const permission = await Notification.requestPermission()
      if (permission !== "granted") throw new Error("Notification permission was not allowed.")

      const registration = await navigator.serviceWorker.register("/sw.js")
      const vapidResponse = await fetch(`${MAIN_SERVER_URL}/api/vapid`)
      if (!vapidResponse.ok) throw new Error("Notification service is not configured.")
      const vapid = await vapidResponse.json()
      if (!vapid.publicKey) throw new Error("Notification key is unavailable.")
      const existing = await registration.pushManager.getSubscription()
      const subscription = existing || await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapid.publicKey),
      })
      const saveResponse = await fetch(`${MAIN_SERVER_URL}/api/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription),
      })
      if (!saveResponse.ok) throw new Error("The server could not save this phone.")
      setPushEnabled(true)
    } catch (error) {
      setPushError(error instanceof Error ? error.message : "Notifications could not be enabled.")
    }
  }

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
        {!pushEnabled && !escaped && (
          <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-blue-900">
            <p className="text-sm font-semibold">Enable emergency notifications</p>
            <p className="mt-1 text-xs">Allow alerts and vibration even when this app is not open.</p>
            <button onClick={enablePushNotifications} className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white">
              Enable Notifications
            </button>
            {pushError && <p className="mt-2 text-xs font-medium text-red-700">{pushError}</p>}
          </div>
        )}
        {hazards.length > 0 && !emergencyData && (
          <div className="mb-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800 shadow-sm">
            <BellRing className="mt-0.5 h-5 w-5 flex-shrink-0" />
            <div>
              <p className="font-bold">Hazard detected</p>
              <p className="mt-1 text-sm">Open the route below and follow it immediately.</p>
            </div>
          </div>
        )}
        {emergencyData ? (
          /* EMERGENCY ROUTE GUIDANCE SCREEN */
          <div className="flex flex-col gap-5">
            <div className="rounded-2xl bg-red-600 p-5 text-center text-white shadow-xl">
              <h2 className="mb-1 text-2xl font-black uppercase tracking-widest">Evacuate Now!</h2>
              <p className="text-sm opacity-90">You are in <strong>{connectedZone}</strong>. Follow the steps below immediately.</p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-wide opacity-90">
                {hazards.map((hazard) => `${hazard.type} ${hazard.status} in ${hazard.zone}`).join(" • ")}
              </p>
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

            {normalRoute && (
              <div className="mt-6 w-full max-w-md rounded-2xl border border-emerald-200 bg-white p-4 text-left shadow-sm">
                <h3 className="flex items-center gap-2 text-sm font-bold text-emerald-700">
                  <Route className="h-4 w-4" /> Normal exit route: {normalRoute.exitLabel}
                  <span className="ml-auto text-xs font-normal text-gray-400">{normalRoute.distance}</span>
                </h3>
                <div className="mt-3 flex flex-col gap-2">
                  {normalRoute.steps?.map((step: any, index: number) => (
                    <div key={step.id || index} className="flex gap-2 rounded-lg bg-emerald-50 p-2 text-sm text-gray-700">
                      <span>{DIRECTION_ICONS[step.direction] || "➡️"}</span>
                      <span>{step.instruction}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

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

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - base64String.length % 4) % 4)
  const rawData = window.atob((base64String + padding).replace(/-/g, "+").replace(/_/g, "/"))
  return Uint8Array.from(rawData, (character) => character.charCodeAt(0))
}
