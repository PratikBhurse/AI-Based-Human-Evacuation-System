import { promises as fs } from "fs"
import path from "path"
import { NextResponse } from "next/server"

const FILE = path.join(process.cwd(), "data", "vapid.json")

export async function GET() {
  try {
    const raw = await fs.readFile(FILE, "utf8")
    const obj = JSON.parse(raw || "{}")
    return NextResponse.json(obj)
  } catch (e) {
    return NextResponse.json({})
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    await fs.writeFile(FILE, JSON.stringify(body, null, 2), "utf8")
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: "failed" }, { status: 500 })
  }
}
