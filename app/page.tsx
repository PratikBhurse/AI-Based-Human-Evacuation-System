"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"

export default function LoginPage() {
  const [name, setName] = useState("")
  const [mobile, setMobile] = useState("")
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  useEffect(() => {
    // If already logged in, skip to dashboard
    const stored = localStorage.getItem("evacUser")
    if (stored) {
      router.push("/dashboard")
    }
  }, [router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")

    if (!name.trim()) return setError("Please enter your name.")
    if (!mobile.trim()) return setError("Please enter your mobile number.")

    setLoading(true)

    // Save to local storage
    const user = {
      id: "u_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      name,
      mobile,
      email: email || undefined,
    }
    
    // Attempt to register with the main Admin Security Dashboard
    try {
      const MAIN_SERVER_URL = process.env.NEXT_PUBLIC_ADMIN_URL || (typeof window !== "undefined" ? `http://${window.location.hostname}:3000` : "http://localhost:3000")
      
      const res = await fetch(`${MAIN_SERVER_URL}/api/users/trapped`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(user)
      })

      if (!res.ok) {
        throw new Error("Failed to register with central server.")
      }

      localStorage.setItem("evacUser", JSON.stringify(user))
      router.push("/dashboard")
    } catch (err: any) {
      setError(err.message || "Network error while connecting to security server.")
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="bg-red-600 p-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-red-600 shadow-md">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h1 className="text-xl font-extrabold text-white">EvacGuide App</h1>
          <p className="mt-1 text-sm text-red-100">Please register to receive emergency guidance</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-6">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Full Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="John Doe"
              className="rounded-lg border border-gray-300 bg-gray-50 px-4 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-200"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Mobile Number *</label>
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="+1 234 567 8900"
              className="rounded-lg border border-gray-300 bg-gray-50 px-4 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-200"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Email (Optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="john@example.com"
              className="rounded-lg border border-gray-300 bg-gray-50 px-4 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-200"
            />
          </div>

          {error && <div className="rounded border-l-4 border-red-500 bg-red-50 p-2 text-xs font-medium text-red-700">{error}</div>}

          <button
            type="submit"
            disabled={loading}
            className="mt-4 w-full rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-md transition-transform active:scale-95 disabled:bg-red-400"
          >
            {loading ? "Connecting..." : "Register & Enable Tracking"}
          </button>
          
          <p className="mt-2 text-center text-xs text-gray-400">
            By registering, you allow background location sharing with the security desk during emergencies.
          </p>
        </form>
      </div>
    </div>
  )
}
