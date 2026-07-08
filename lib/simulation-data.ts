// Simulated IoT sensor data and building layout for the emergency evacuation system

export function clone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj))
}

export interface Sensor {
  id: string
  type: "smoke" | "flame" | "temperature" | "gas"
  label: string
  x: number // percentage position on floor map
  y: number // percentage position on floor map
  value: number
  unit: string
  status: "normal" | "warning" | "danger"
  zone: string
}

export interface Zone {
  id: string
  name: string
  x: number
  y: number
  width: number
  height: number
  status: "safe" | "warning" | "danger" | "blocked"
}

export interface Exit {
  id: string
  label: string
  x: number
  y: number
  status: "open" | "blocked"
}

export interface PathNode {
  x: number
  y: number
}

export interface EvacuationPath {
  id: string
  from: string
  to: string
  nodes: PathNode[]
  status: "recommended" | "alternative" | "blocked"
}

export interface Alert {
  id: string
  type: "critical" | "warning" | "info"
  message: string
  timestamp: string
  sensorId: string
  zone: string
}

export const BUILDING_ZONES: Zone[] = [
  { id: "z1", name: "Main Hall", x: 5, y: 10, width: 40, height: 35, status: "safe" },
  { id: "z2", name: "Conference Room A", x: 50, y: 10, width: 22, height: 35, status: "danger" },
  { id: "z3", name: "Conference Room B", x: 76, y: 10, width: 20, height: 35, status: "warning" },
  { id: "z4", name: "Corridor", x: 5, y: 48, width: 91, height: 10, status: "safe" },
  { id: "z5", name: "Office Wing A", x: 5, y: 61, width: 28, height: 30, status: "safe" },
  { id: "z6", name: "Office Wing B", x: 37, y: 61, width: 28, height: 30, status: "safe" },
  { id: "z7", name: "Server Room", x: 69, y: 61, width: 27, height: 30, status: "warning" },
]

export const EXITS: Exit[] = [
  { id: "e1", label: "Exit A", x: 3, y: 52, status: "open" },
  { id: "e2", label: "Exit B", x: 97, y: 52, status: "open" },
  { id: "e3", label: "Exit C", x: 50, y: 96, status: "open" },
  { id: "e4", label: "Exit D", x: 70, y: 3, status: "blocked" },
]

export const SENSORS: Sensor[] = [
  { id: "s1", type: "smoke", label: "Smoke-01", x: 60, y: 25, value: 850, unit: "ppm", status: "danger", zone: "Conference Room A" },
  { id: "s2", type: "flame", label: "Flame-01", x: 55, y: 30, value: 1, unit: "", status: "danger", zone: "Conference Room A" },
  { id: "s3", type: "temperature", label: "Temp-01", x: 65, y: 20, value: 78, unit: "C", status: "danger", zone: "Conference Room A" },
  { id: "s4", type: "smoke", label: "Smoke-02", x: 85, y: 25, value: 320, unit: "ppm", status: "warning", zone: "Conference Room B" },
  { id: "s5", type: "temperature", label: "Temp-02", x: 80, y: 30, value: 42, unit: "C", status: "warning", zone: "Conference Room B" },
  { id: "s6", type: "smoke", label: "Smoke-03", x: 25, y: 25, value: 45, unit: "ppm", status: "normal", zone: "Main Hall" },
  { id: "s7", type: "temperature", label: "Temp-03", x: 20, y: 30, value: 24, unit: "C", status: "normal", zone: "Main Hall" },
  { id: "s8", type: "gas", label: "Gas-01", x: 80, y: 75, value: 180, unit: "ppm", status: "warning", zone: "Server Room" },
  { id: "s9", type: "temperature", label: "Temp-04", x: 82, y: 70, value: 38, unit: "C", status: "warning", zone: "Server Room" },
  { id: "s10", type: "smoke", label: "Smoke-04", x: 20, y: 75, value: 20, unit: "ppm", status: "normal", zone: "Office Wing A" },
  { id: "s11", type: "temperature", label: "Temp-05", x: 50, y: 75, value: 23, unit: "C", status: "normal", zone: "Office Wing B" },
  { id: "s12", type: "smoke", label: "Smoke-05", x: 50, y: 52, value: 110, unit: "ppm", status: "normal", zone: "Corridor" },
]

export const EVACUATION_PATHS: EvacuationPath[] = [
  {
    id: "p1",
    from: "Conference Room A",
    to: "Exit A",
    nodes: [
      { x: 60, y: 35 },
      { x: 48, y: 35 },
      { x: 48, y: 52 },
      { x: 5, y: 52 },
    ],
    status: "recommended",
  },
  {
    id: "p2",
    from: "Conference Room B",
    to: "Exit B",
    nodes: [
      { x: 85, y: 35 },
      { x: 85, y: 52 },
      { x: 97, y: 52 },
    ],
    status: "recommended",
  },
  {
    id: "p3",
    from: "Server Room",
    to: "Exit C",
    nodes: [
      { x: 80, y: 75 },
      { x: 50, y: 75 },
      { x: 50, y: 96 },
    ],
    status: "alternative",
  },
  {
    id: "p4",
    from: "Main Hall",
    to: "Exit A",
    nodes: [
      { x: 25, y: 35 },
      { x: 25, y: 52 },
      { x: 5, y: 52 },
    ],
    status: "recommended",
  },
]

export const ALERTS: Alert[] = [
  { id: "a1", type: "critical", message: "Fire detected in Conference Room A - Immediate evacuation required", timestamp: "14:32:05", sensorId: "s2", zone: "Conference Room A" },
  { id: "a2", type: "critical", message: "Smoke level CRITICAL (850 ppm) in Conference Room A", timestamp: "14:32:03", sensorId: "s1", zone: "Conference Room A" },
  { id: "a3", type: "critical", message: "Temperature exceeds 75C in Conference Room A", timestamp: "14:31:58", sensorId: "s3", zone: "Conference Room A" },
  { id: "a4", type: "warning", message: "Elevated smoke detected in Conference Room B (320 ppm)", timestamp: "14:32:10", sensorId: "s4", zone: "Conference Room B" },
  { id: "a5", type: "warning", message: "Temperature rising in Server Room (38C)", timestamp: "14:31:45", sensorId: "s9", zone: "Server Room" },
  { id: "a6", type: "warning", message: "Gas leak detected in Server Room (180 ppm)", timestamp: "14:31:30", sensorId: "s8", zone: "Server Room" },
  { id: "a7", type: "info", message: "Exit D blocked - Rerouting evacuees via Exit A and Exit B", timestamp: "14:32:08", sensorId: "", zone: "System" },
  { id: "a8", type: "info", message: "Evacuation paths calculated for 4 active zones", timestamp: "14:32:06", sensorId: "", zone: "System" },
]

export const SENSOR_HISTORY = {
  smoke: [
    { time: "14:25", value: 30 },
    { time: "14:26", value: 35 },
    { time: "14:27", value: 55 },
    { time: "14:28", value: 120 },
    { time: "14:29", value: 280 },
    { time: "14:30", value: 450 },
    { time: "14:31", value: 650 },
    { time: "14:32", value: 850 },
  ],
  temperature: [
    { time: "14:25", value: 24 },
    { time: "14:26", value: 26 },
    { time: "14:27", value: 31 },
    { time: "14:28", value: 38 },
    { time: "14:29", value: 48 },
    { time: "14:30", value: 58 },
    { time: "14:31", value: 68 },
    { time: "14:32", value: 78 },
  ],
  gas: [
    { time: "14:25", value: 50 },
    { time: "14:26", value: 55 },
    { time: "14:27", value: 70 },
    { time: "14:28", value: 95 },
    { time: "14:29", value: 120 },
    { time: "14:30", value: 145 },
    { time: "14:31", value: 165 },
    { time: "14:32", value: 180 },
  ],
}
