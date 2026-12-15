import { AlertTriangle, CheckCircle2, Clock, Route, ShieldAlert } from 'lucide-react'
import {
  RISK_ORDER,
  RISK_VISUALS,
  formatDuration,
  formatShortTime,
} from '../lib/risk'
import type { PlannedRoute } from '../types/routing'

interface RouteCardsProps {
  routes: PlannedRoute[]
  selectedRouteId: string | null
  onSelectRoute: (routeId: string) => void
}

export function RouteCards({ routes, selectedRouteId, onSelectRoute }: RouteCardsProps) {
  if (routes.length === 0) return null

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Route Options ({routes.length})
        </h2>
        <span className="text-[11px] text-slate-400">Ranked by safety &amp; time</span>
      </div>

      {routes.map((route) => {
        const selected = route.id === selectedRouteId
        const summary = route.risk_summary
        const maxVis = RISK_VISUALS[summary.max_risk]
        const totalMiles = Math.max(1, summary.total_miles)

        return (
          <button
            key={route.id}
            type="button"
            onClick={() => onSelectRoute(route.id)}
            className={`w-full rounded-xl border p-3.5 text-left transition cursor-pointer ${
              selected
                ? 'border-[#0a3641] bg-[#0a3641]/[0.03] ring-2 ring-[#0a3641]/15 shadow-xs'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {route.recommended && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                      <CheckCircle2 className="h-3 w-3" />
                      Recommended
                    </span>
                  )}
                  <span className="text-xs font-semibold text-slate-400">#{route.rank}</span>
                </div>
                <h3 className="mt-1 truncate text-sm font-semibold text-slate-900">
                  {route.name}
                </h3>
              </div>

              <span
                className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${maxVis.bg} ${maxVis.text} ${maxVis.border}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${maxVis.dot}`} />
                {maxVis.label}
              </span>
            </div>

            {route.recommendation_reason && (
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                {route.recommendation_reason}
              </p>
            )}

            <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                <span className="flex items-center gap-1 text-[10px] text-slate-400">
                  <Clock className="h-3 w-3" />
                  Drive Time
                </span>
                <span className="font-semibold tabular-nums text-slate-900">
                  {formatDuration(route.duration_minutes)}
                </span>
              </div>

              <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                <span className="flex items-center gap-1 text-[10px] text-slate-400">
                  <Route className="h-3 w-3" />
                  Distance
                </span>
                <span className="font-semibold tabular-nums text-slate-900">
                  {route.distance_miles.toLocaleString()} mi
                </span>
              </div>

              <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                <span className="block text-[10px] text-slate-400">Avg Risk</span>
                <span className="font-semibold tabular-nums text-slate-900">
                  {summary.average_risk.toFixed(2)} / 4
                </span>
              </div>
            </div>

            {/* Proportional risk-miles bar */}
            <div className="mt-2.5">
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
                {RISK_ORDER.map((slug) => {
                  const mi = summary.miles_by_risk[slug] ?? 0
                  if (mi <= 0) return null
                  const pct = (mi / totalMiles) * 100
                  return (
                    <div
                      key={slug}
                      style={{
                        width: `${pct}%`,
                        backgroundColor: RISK_VISUALS[slug].color,
                      }}
                      title={`${RISK_VISUALS[slug].label}: ${mi} mi`}
                    />
                  )
                })}
              </div>

              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] text-slate-500">
                <span className="tabular-nums">ETA {formatShortTime(route.eta_utc)}</span>
                <div className="flex items-center gap-2 tabular-nums">
                  {summary.no_travel_miles > 0 && (
                    <span className="inline-flex items-center gap-0.5 font-semibold text-purple-700">
                      <ShieldAlert className="h-3 w-3" />
                      {summary.no_travel_miles} mi No Travel
                    </span>
                  )}
                  {summary.severe_miles > 0 && (
                    <span className="font-semibold text-red-600">
                      {summary.severe_miles} mi Severe
                    </span>
                  )}
                  {summary.high_miles > 0 && (
                    <span className="font-medium text-orange-600">
                      {summary.high_miles} mi High
                    </span>
                  )}
                  {summary.no_travel_miles === 0 &&
                    summary.severe_miles === 0 &&
                    summary.high_miles === 0 && (
                      <span className="text-emerald-700 font-medium">
                        {summary.moderate_miles > 0
                          ? `${summary.moderate_miles} mi Moderate`
                          : 'All clear'}
                      </span>
                    )}
                </div>
              </div>

              {summary.load_escalation_count > 0 && (
                <div className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-amber-700">
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  Load weight escalated risk at {summary.load_escalation_count} checkpoint
                  {summary.load_escalation_count > 1 ? 's' : ''}
                </div>
              )}
            </div>
          </button>
        )
      })}
    </div>
  )
}
