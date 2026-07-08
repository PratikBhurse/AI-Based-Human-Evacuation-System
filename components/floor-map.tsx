import { useState } from "react"
import type {
  Sensor,
  Zone,
  Exit,
  EvacuationPath,
} from "@/lib/simulation-data"
import { Flame, Wind, Thermometer, AlertTriangle, User } from "lucide-react"

function getPathFillColor(status: string) {
  switch (status) {
    case "recommended":
      return "fill-safe"
    case "alternative":
      return "fill-info"
    case "blocked":
      return "fill-danger"
    default:
      return "fill-muted-foreground"
  }
}

function getZoneColor(status: Zone["status"]) {
  switch (status) {
    case "safe":
      return "fill-safe/10 stroke-safe/30"
    case "warning":
      return "fill-warning/15 stroke-warning/40"
    case "danger":
      return "fill-danger/20 stroke-danger/50"
    case "blocked":
      return "fill-muted/30 stroke-muted-foreground/30"
  }
}

function getZoneTextColor(status: Zone["status"]) {
  switch (status) {
    case "safe":
      return "fill-safe"
    case "warning":
      return "fill-warning"
    case "danger":
      return "fill-danger"
    case "blocked":
      return "fill-muted-foreground"
  }
}

function getSensorIcon(type: Sensor["type"]) {
  switch (type) {
    case "flame":
      return Flame
    case "smoke":
      return Wind
    case "temperature":
      return Thermometer
    case "gas":
      return AlertTriangle
  }
}

function getSensorStatusColor(status: Sensor["status"]) {
  switch (status) {
    case "normal":
      return "text-safe"
    case "warning":
      return "text-warning"
    case "danger":
      return "text-danger"
  }
}

function getPathColor(status: string) {
  switch (status) {
    case "recommended":
      return "stroke-safe"
    case "alternative":
      return "stroke-info"
    case "blocked":
      return "stroke-danger"
    default:
      return "stroke-muted-foreground"
  }
}

interface FloorMapProps {
  zones: Zone[]
  exits: Exit[]
  sensors: Sensor[]
  paths: EvacuationPath[]
  tick: number
  users?: any[]
}

export function FloorMap({ zones, exits, sensors, paths, tick, users = [] }: FloorMapProps) {
  const [hoveredSensor, setHoveredSensor] = useState<string | null>(null)
  const [showPaths, setShowPaths] = useState(true)
  const [showSensors, setShowSensors] = useState(true)
  const [showUsers, setShowUsers] = useState(true)

  // Build a map of zone -> user count
  const usersByZone: Record<string, any[]> = {}
  for (const u of users) {
    if (u.lastZone) {
      if (!usersByZone[u.lastZone]) usersByZone[u.lastZone] = []
      usersByZone[u.lastZone].push(u)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-medium text-foreground">Building Floor Plan</h3>
          <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            Tick #{tick}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowPaths(!showPaths)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              showPaths ? "bg-safe/20 text-safe" : "bg-secondary text-muted-foreground"
            }`}
          >
            Paths
          </button>
          <button
            onClick={() => setShowSensors(!showSensors)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              showSensors ? "bg-info/20 text-info" : "bg-secondary text-muted-foreground"
            }`}
          >
            Sensors
          </button>
          <button
            onClick={() => setShowUsers(!showUsers)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              showUsers ? "bg-orange-100 text-orange-600" : "bg-secondary text-muted-foreground"
            }`}
          >
            Users ({users.length})
          </button>
        </div>
      </div>

      <div className="relative w-full overflow-hidden rounded-lg border border-border bg-background">
        <svg viewBox="0 0 100 100" className="h-auto w-full" preserveAspectRatio="xMidYMid meet">
          {/* Grid background */}
          <defs>
            <pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse">
              <path d="M 5 0 L 0 0 0 5" fill="none" stroke="hsl(220, 15%, 14%)" strokeWidth="0.1" />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#grid)" />

          {/* Building zones */}
          {zones.map((zone) => (
            <g key={zone.id}>
              <rect
                x={zone.x}
                y={zone.y}
                width={zone.width}
                height={zone.height}
                className={`${getZoneColor(zone.status)} transition-all duration-700`}
                strokeWidth="0.3"
                rx="0.5"
              />
              <text
                x={zone.x + zone.width / 2}
                y={zone.y + zone.height / 2 - 1.5}
                textAnchor="middle"
                className={`${getZoneTextColor(zone.status)} text-[2.2px] font-medium`}
              >
                {zone.name}
              </text>
              <text
                x={zone.x + zone.width / 2}
                y={zone.y + zone.height / 2 + 2}
                textAnchor="middle"
                className="fill-muted-foreground text-[1.6px]"
              >
                {zone.status.toUpperCase()}
              </text>

              {/* Danger pulse effect */}
              {zone.status === "danger" && (
                <rect
                  x={zone.x}
                  y={zone.y}
                  width={zone.width}
                  height={zone.height}
                  className="fill-danger/10 stroke-danger/60 animate-pulse-danger"
                  strokeWidth="0.4"
                  rx="0.5"
                />
              )}

              {/* Warning shimmer */}
              {zone.status === "warning" && (
                <rect
                  x={zone.x}
                  y={zone.y}
                  width={zone.width}
                  height={zone.height}
                  className="fill-warning/5 stroke-warning/40 animate-pulse"
                  strokeWidth="0.25"
                  rx="0.5"
                />
              )}
            </g>
          ))}

          {/* Evacuation paths */}
          {showPaths &&
            paths.map((path) => {
              if (path.nodes.length < 2) return null
              const d = path.nodes
                .map((node, i) => `${i === 0 ? "M" : "L"} ${node.x} ${node.y}`)
                .join(" ")
              return (
                <g key={path.id}>
                  <path
                    d={d}
                    fill="none"
                    className={getPathColor(path.status)}
                    strokeWidth="0.6"
                    strokeDasharray={path.status === "alternative" ? "1.5 0.8" : "none"}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.8}
                  />
                  {/* Destination dot */}
                  <circle
                    cx={path.nodes[path.nodes.length - 1].x}
                    cy={path.nodes[path.nodes.length - 1].y}
                    r="1.2"
                    className={`${getPathFillColor(path.status)} animate-pulse`}
                    opacity={0.8}
                  />
                  {/* Origin dot */}
                  <circle
                    cx={path.nodes[0].x}
                    cy={path.nodes[0].y}
                    r="0.8"
                    className={getPathFillColor(path.status)}
                    opacity={0.5}
                  />
                </g>
              )
            })}

          {/* Exits */}
          {exits.map((exit) => (
            <g key={exit.id}>
              <rect
                x={exit.x - 2.5}
                y={exit.y - 1.5}
                width="5"
                height="3"
                rx="0.5"
                className={
                  exit.status === "open"
                    ? "fill-safe/30 stroke-safe"
                    : "fill-danger/30 stroke-danger"
                }
                strokeWidth="0.3"
              />
              <text
                x={exit.x}
                y={exit.y + 0.5}
                textAnchor="middle"
                className={`text-[1.6px] font-bold ${
                  exit.status === "open" ? "fill-safe" : "fill-danger"
                }`}
              >
                {exit.label}
              </text>
              {exit.status === "blocked" && (
                <line
                  x1={exit.x - 2}
                  y1={exit.y - 1}
                  x2={exit.x + 2}
                  y2={exit.y + 1}
                  className="stroke-danger"
                  strokeWidth="0.3"
                />
              )}
            </g>
          ))}

          {/* Sensors */}
          {showSensors &&
            sensors.map((sensor) => {
              const isHovered = hoveredSensor === sensor.id
              return (
                <g
                  key={sensor.id}
                  onMouseEnter={() => setHoveredSensor(sensor.id)}
                  onMouseLeave={() => setHoveredSensor(null)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={sensor.x}
                    cy={sensor.y}
                    r={isHovered ? 1.8 : 1.2}
                    className={`transition-all duration-200 ${
                      sensor.status === "danger"
                        ? "fill-danger animate-pulse-danger"
                        : sensor.status === "warning"
                          ? "fill-warning"
                          : "fill-safe"
                    }`}
                  />

                  {isHovered && (
                    <g>
                      <rect
                        x={sensor.x + 2}
                        y={sensor.y - 5}
                        width="18"
                        height="8"
                        rx="0.5"
                        className="fill-card stroke-border"
                        strokeWidth="0.2"
                      />
                      <text
                        x={sensor.x + 3}
                        y={sensor.y - 2.5}
                        className="fill-foreground text-[1.6px] font-medium"
                      >
                        {sensor.label}
                      </text>
                      <text
                        x={sensor.x + 3}
                        y={sensor.y + 0.5}
                        className={`text-[1.6px] font-bold ${
                          sensor.status === "danger"
                            ? "fill-danger"
                            : sensor.status === "warning"
                              ? "fill-warning"
                              : "fill-safe"
                        }`}
                      >
                        {sensor.type === "flame"
                          ? "FIRE DETECTED"
                          : `${sensor.value} ${sensor.unit}`}
                      </text>
                    </g>
                  )}
                </g>
              )
            })}
          {/* User location pins per zone */}
          {showUsers && zones.map((zone) => {
            const zoneUsers = usersByZone[zone.name] || []
            if (zoneUsers.length === 0) return null
            const cx = zone.x + zone.width / 2
            const cy = zone.y + zone.height - 5
            const hasHelp = zoneUsers.some((u) => u.status === "help_needed")
            return (
              <g key={`user-${zone.id}`}>
                <circle cx={cx} cy={cy} r="3.2" className={hasHelp ? "fill-orange-500 animate-pulse" : "fill-blue-500"} opacity={0.85} />
                <text x={cx} y={cy + 0.6} textAnchor="middle" className="fill-white text-[2px] font-black">
                  {zoneUsers.length > 99 ? "99+" : zoneUsers.length}
                </text>
                <text x={cx} y={cy + 4.2} textAnchor="middle" className="fill-blue-300 text-[1.6px]">
                  {hasHelp ? "⚠ SOS" : "users"}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-full bg-safe" />
          <span>Safe Zone</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-full bg-warning" />
          <span>Warning</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-full bg-danger" />
          <span>Danger</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-4 w-4 border-t-2 border-safe" />
          <span>Evacuation Path</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-full bg-blue-500" />
          <span>Users in Zone</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-full bg-orange-500" />
          <span>SOS / Needs Help</span>
        </div>
      </div>
    </div>
  )
}

interface SensorListProps {
  sensors: Sensor[]
}

export function SensorList({ sensors }: SensorListProps) {
  return (
    <div className="flex flex-col gap-2">
      {sensors.map((sensor) => {
        const Icon = getSensorIcon(sensor.type)
        return (
          <div
            key={sensor.id}
            className={`flex items-center justify-between rounded-md border px-3 py-2 transition-colors ${
              sensor.status === "danger"
                ? "border-danger/30 bg-danger/5"
                : sensor.status === "warning"
                  ? "border-warning/30 bg-warning/5"
                  : "border-border bg-card"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Icon className={`h-4 w-4 ${getSensorStatusColor(sensor.status)}`} />
              <div>
                <p className="text-xs font-medium text-foreground">{sensor.label}</p>
                <p className="text-[10px] text-muted-foreground">{sensor.zone}</p>
              </div>
            </div>
            <div className="text-right">
              <p className={`text-xs font-mono font-bold ${getSensorStatusColor(sensor.status)}`}>
                {sensor.type === "flame" ? (sensor.value ? "DETECTED" : "CLEAR") : `${sensor.value} ${sensor.unit}`}
              </p>
              <p
                className={`text-[10px] font-medium uppercase ${getSensorStatusColor(sensor.status)}`}
              >
                {sensor.status}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
