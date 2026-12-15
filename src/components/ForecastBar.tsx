import { CloudRain, Eye, EyeOff, Pause, Play, ShieldAlert, Snowflake, Wind } from 'lucide-react'
import { formatShortTime } from '../lib/risk'
import type { CorridorHeatmap, HeatmapMetric, PlannedRoute } from '../types/routing'

interface ForecastBarProps {
  heatmap: CorridorHeatmap
  activeRoute: PlannedRoute | null
  forecastHour: number
  isPlaying: boolean
  metric: HeatmapMetric
  visible: boolean
  onHourChange: (hour: number) => void
  onTogglePlay: () => void
  onMetricChange: (metric: HeatmapMetric) => void
  onToggleVisible: () => void
}

const METRIC_OPTIONS: { id: HeatmapMetric; label: string; icon: typeof ShieldAlert }[] = [
  { id: 'risk', label: 'Risk', icon: ShieldAlert },
  { id: 'wind', label: 'Wind', icon: Wind },
  { id: 'rain', label: 'Rain', icon: CloudRain },
  { id: 'snow', label: 'Snow', icon: Snowflake },
]

export function ForecastBar({
  heatmap,
  activeRoute,
  forecastHour,
  isPlaying,
  metric,
  visible,
  onHourChange,
  onTogglePlay,
  onMetricChange,
  onToggleVisible,
}: ForecastBarProps) {
  const maxHour = Math.max(0, heatmap.frames.length - 1)
  const frame = heatmap.frames[Math.min(forecastHour, maxHour)]

  let truckStatus = ''
  if (activeRoute && frame && activeRoute.checkpoints.length >= 2) {
    const slotMs = new Date(frame.time_utc).getTime()
    const depMs = new Date(activeRoute.checkpoints[0].eta_utc).getTime()
    const arrMs = new Date(
      activeRoute.checkpoints[activeRoute.checkpoints.length - 1].eta_utc,
    ).getTime()

    if (slotMs < depMs) {
      truckStatus = 'Before departure'
    } else if (slotMs > arrMs) {
      truckStatus = 'Trip completed'
    } else {
      const pct = arrMs > depMs ? (slotMs - depMs) / (arrMs - depMs) : 0
      const approxMile = Math.round(pct * activeRoute.distance_miles)
      truckStatus = `En route · ~Mi ${approxMile}`
    }
  }

  return (
    <div className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-slate-200/90 bg-white/95 px-4 py-3 shadow-xl backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause forecast playback' : 'Play forecast playback'}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0a3641] text-white hover:bg-[#0d4856] transition cursor-pointer"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
          </button>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold tabular-nums text-slate-900">
                +{forecastHour}h Forecast
              </span>
              {frame && (
                <span className="text-xs text-slate-500">{formatShortTime(frame.time_utc)}</span>
              )}
            </div>
            {truckStatus && (
              <span className="text-[11px] font-medium text-[#0a3641]">{truckStatus}</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center rounded-lg bg-slate-100 p-0.5">
            {METRIC_OPTIONS.map(({ id, label, icon: Icon }) => {
              const active = metric === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onMetricChange(id)}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-white text-[#0a3641] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {label}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={onToggleVisible}
            title={visible ? 'Hide weather heatmap' : 'Show weather heatmap'}
            className={`rounded-lg border p-1.5 transition cursor-pointer ${
              visible
                ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                : 'border-slate-200 bg-slate-100 text-slate-400'
            }`}
          >
            {visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <input
          type="range"
          min={0}
          max={maxHour}
          step={1}
          value={forecastHour}
          aria-label="Forecast hour offset (0 to 48 hours)"
          onChange={(e) => onHourChange(Number(e.target.value))}
          className="forecast-slider w-full"
        />
      </div>

      <div className="mt-1 flex justify-between text-[10px] font-medium tabular-nums text-slate-400">
        <span>0h (Departure)</span>
        <span>+12h</span>
        <span>+24h</span>
        <span>+36h</span>
        <span>+48h</span>
      </div>
    </div>
  )
}
