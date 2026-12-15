import { CloudRain, Snowflake, Wind } from 'lucide-react'
import { RISK_VISUALS, formatShortTime } from '../lib/risk'
import type { RouteCheckpoint } from '../types/routing'

interface CheckpointListProps {
  checkpoints: RouteCheckpoint[]
  selectedCheckpointIndex: number | null
  onSelectCheckpoint: (cp: RouteCheckpoint) => void
}

export function CheckpointList({
  checkpoints,
  selectedCheckpointIndex,
  onSelectCheckpoint,
}: CheckpointListProps) {
  if (checkpoints.length === 0) return null

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Checkpoints ({checkpoints.length})
        </h2>
        <span className="text-[11px] text-slate-400">Click to inspect on map</span>
      </div>

      <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        {checkpoints.map((cp) => {
          const vis = RISK_VISUALS[cp.risk.level]
          const active = selectedCheckpointIndex === cp.index

          return (
            <button
              key={cp.index}
              type="button"
              onClick={() => onSelectCheckpoint(cp)}
              className={`w-full px-3 py-2.5 text-left transition cursor-pointer ${
                active ? 'bg-[#0a3641]/[0.06]' : 'hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex h-5 min-w-[44px] items-center justify-center rounded bg-slate-100 px-1.5 text-[11px] font-semibold tabular-nums text-slate-700">
                    Mi {cp.mile_marker.toFixed(0)}
                  </span>
                  <span className="truncate text-xs font-medium text-slate-700">
                    {formatShortTime(cp.eta_utc)}
                  </span>
                </div>

                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${vis.bg} ${vis.text} ${vis.border}`}
                >
                  {vis.label}
                </span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Wind className="h-3 w-3 text-slate-400" />
                  {cp.weather.wind_mph.toFixed(0)} mph
                </span>
                <span className="inline-flex items-center gap-1">
                  <CloudRain className="h-3 w-3 text-slate-400" />
                  {cp.weather.rain_in_hr.toFixed(2)} in/h
                </span>
                <span className="inline-flex items-center gap-1">
                  <Snowflake className="h-3 w-3 text-slate-400" />
                  {cp.weather.snow_in_hr.toFixed(2)} in/h
                </span>
                <span className="ml-auto text-slate-400">{cp.weather.temp_f.toFixed(0)}°F</span>
              </div>

              {cp.risk.load_escalated && (
                <p className="mt-1 text-[10px] font-medium text-amber-700">
                  {cp.risk.reasons[0]}
                </p>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
