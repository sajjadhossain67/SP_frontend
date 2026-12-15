import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Info, Menu, X } from 'lucide-react'
import { CheckpointList } from './components/CheckpointList'
import { ForecastBar } from './components/ForecastBar'
import { RiskRulesModal } from './components/RiskRulesModal'
import { RouteCards } from './components/RouteCards'
import { RouteMap } from './components/RouteMap'
import { SpotterLogo } from './components/SpotterLogo'
import { TripForm } from './components/TripForm'
import { planTrip } from './lib/api'
import {
  RISK_ORDER,
  RISK_VISUALS,
  formatDuration,
  formatShortTime,
  toLocalDateTimeInputValue,
} from './lib/risk'
import type {
  HeatmapMetric,
  PlaceSuggestion,
  RouteCheckpoint,
  SamplingInterval,
  TripPlanResponse,
} from './types/routing'

function defaultDepartureLocal(): string {
  const d = new Date()
  d.setMinutes(0, 0, 0)
  d.setHours(d.getHours() + 1)
  return toLocalDateTimeInputValue(d)
}

export default function App() {
  const [originText, setOriginText] = useState('Chicago, IL')
  const [originPlace, setOriginPlace] = useState<PlaceSuggestion | null>(null)
  const [destText, setDestText] = useState('Denver, CO')
  const [destPlace, setDestPlace] = useState<PlaceSuggestion | null>(null)
  const [departureLocal, setDepartureLocal] = useState(defaultDepartureLocal)
  const [loadWeightLb, setLoadWeightLb] = useState<number>(42000)
  const [intervalMiles, setIntervalMiles] = useState<SamplingInterval>(25)

  const [tripData, setTripData] = useState<TripPlanResponse | null>(null)
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null)
  const [selectedCheckpointIndex, setSelectedCheckpointIndex] = useState<number | null>(null)

  const [forecastHour, setForecastHour] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [heatmapMetric, setHeatmapMetric] = useState<HeatmapMetric>('risk')
  const [heatmapVisible, setHeatmapVisible] = useState(true)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)

  const activeRequestRef = useRef<AbortController | null>(null)

  const activeRoute = useMemo(() => {
    if (!tripData || tripData.routes.length === 0) return null
    return tripData.routes.find((r) => r.id === selectedRouteId) ?? tripData.routes[0]
  }, [tripData, selectedRouteId])

  // Playback loop for the 0-48h forecast timeline
  useEffect(() => {
    if (!isPlaying || !tripData?.heatmap?.frames.length) return
    const maxHour = tripData.heatmap.frames.length - 1
    const timer = window.setInterval(() => {
      setForecastHour((prev) => (prev >= maxHour ? 0 : prev + 1))
    }, 260)
    return () => window.clearInterval(timer)
  }, [isPlaying, tripData])

  const executePlan = useCallback(
    async (opts?: {
      origin?: string
      originPlaceOverride?: PlaceSuggestion | null
      dest?: string
      destPlaceOverride?: PlaceSuggestion | null
      weight?: number
    }) => {
      const oText = (opts?.origin ?? originText).trim()
      const dText = (opts?.dest ?? destText).trim()
      const oPlace = opts?.originPlaceOverride !== undefined ? opts.originPlaceOverride : originPlace
      const dPlace = opts?.destPlaceOverride !== undefined ? opts.destPlaceOverride : destPlace
      const weight = opts?.weight ?? loadWeightLb

      if (!oText || !dText) {
        setError('Please enter both an origin and a destination.')
        return
      }

      const parsedDep = new Date(departureLocal)
      if (Number.isNaN(parsedDep.getTime())) {
        setError('Please choose a valid departure date and time.')
        return
      }

      activeRequestRef.current?.abort()
      const controller = new AbortController()
      activeRequestRef.current = controller

      setLoading(true)
      setError(null)
      setIsPlaying(false)

      try {
        const result = await planTrip(
          {
            origin: oText,
            origin_lat: oPlace?.lat ?? null,
            origin_lon: oPlace?.lon ?? null,
            destination: dText,
            destination_lat: dPlace?.lat ?? null,
            destination_lon: dPlace?.lon ?? null,
            departure_time: parsedDep.toISOString(),
            load_weight_lb: weight,
            interval_miles: intervalMiles,
          },
          controller.signal,
        )

        setTripData(result)
        setSelectedRouteId(result.recommended_route_id ?? result.routes[0]?.id ?? null)
        setSelectedCheckpointIndex(null)
        setForecastHour(0)
        setMobileDrawerOpen(false)
      } catch (err) {
        if ((err as Error).name === 'AbortError') return
        setError(err instanceof Error ? err.message : 'Something went wrong while planning routes.')
      } finally {
        setLoading(false)
      }
    },
    [originText, originPlace, destText, destPlace, departureLocal, loadWeightLb, intervalMiles],
  )

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void executePlan()
  }

  const handleSwapLocations = () => {
    setOriginText(destText)
    setDestText(originText)
    setOriginPlace(destPlace)
    setDestPlace(originPlace)
  }

  const handleApplyPreset = (origin: string, destination: string, weight: number) => {
    setOriginText(origin)
    setOriginPlace(null)
    setDestText(destination)
    setDestPlace(null)
    setLoadWeightLb(weight)
    void executePlan({
      origin,
      originPlaceOverride: null,
      dest: destination,
      destPlaceOverride: null,
      weight,
    })
  }

  const handleSelectRoute = useCallback((routeId: string) => {
    setSelectedRouteId(routeId)
    setSelectedCheckpointIndex(null)
  }, [])

  const handleSelectCheckpoint = useCallback((cp: RouteCheckpoint) => {
    setSelectedCheckpointIndex(cp.index)
  }, [])

  return (
    <div className="flex h-full w-full overflow-hidden bg-slate-100">
      {/* Mobile sidebar toggle */}
      <button
        type="button"
        onClick={() => setMobileDrawerOpen((v) => !v)}
        aria-label="Toggle route planner sidebar"
        className="fixed left-3 top-3 z-[600] flex items-center gap-1.5 rounded-xl bg-[#0a3641] px-3 py-2 text-xs font-semibold text-white shadow-lg lg:hidden"
      >
        {mobileDrawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        {mobileDrawerOpen ? 'Close' : 'Planner'}
      </button>

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-[550] flex w-[380px] max-w-[92vw] flex-col border-r border-slate-200 bg-white shadow-xl transition-transform duration-200 lg:static lg:translate-x-0 lg:shadow-none ${
          mobileDrawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <header className="flex items-center justify-between bg-[#0a3641] px-4 py-3.5 text-white shrink-0">
          <SpotterLogo />

          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-white/20 transition cursor-pointer"
          >
            <Info className="h-3.5 w-3.5" />
            Risk Rules
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          <TripForm
            originText={originText}
            originPlace={originPlace}
            destText={destText}
            destPlace={destPlace}
            departureLocal={departureLocal}
            loadWeightLb={loadWeightLb}
            intervalMiles={intervalMiles}
            loading={loading}
            error={error}
            onOriginTextChange={setOriginText}
            onOriginPlaceChange={setOriginPlace}
            onDestTextChange={setDestText}
            onDestPlaceChange={setDestPlace}
            onSwapLocations={handleSwapLocations}
            onDepartureChange={setDepartureLocal}
            onLoadWeightChange={setLoadWeightLb}
            onIntervalChange={setIntervalMiles}
            onApplyPreset={handleApplyPreset}
            onSubmit={handleSubmit}
          />

          {tripData && (
            <>
              <div className="border-t border-slate-100 pt-4">
                <RouteCards
                  routes={tripData.routes}
                  selectedRouteId={activeRoute?.id ?? null}
                  onSelectRoute={handleSelectRoute}
                />
              </div>

              {activeRoute && (
                <div className="border-t border-slate-100 pt-4 pb-2">
                  <CheckpointList
                    checkpoints={activeRoute.checkpoints}
                    selectedCheckpointIndex={selectedCheckpointIndex}
                    onSelectCheckpoint={handleSelectCheckpoint}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </aside>

      {/* Main Map Area */}
      <main className="relative flex-1 h-full min-w-0">
        <RouteMap
          origin={tripData?.trip.origin ?? null}
          destination={tripData?.trip.destination ?? null}
          routes={tripData?.routes ?? []}
          selectedRouteId={activeRoute?.id ?? null}
          selectedCheckpointIndex={selectedCheckpointIndex}
          heatmap={tripData?.heatmap ?? null}
          forecastHour={forecastHour}
          heatmapMetric={heatmapMetric}
          heatmapVisible={heatmapVisible}
          onSelectRoute={handleSelectRoute}
          onSelectCheckpoint={handleSelectCheckpoint}
        />

        {/* Top-left floating risk legend & active route summary */}
        <div className="pointer-events-none absolute left-4 right-14 top-14 lg:top-4 z-[450] flex flex-wrap items-center gap-2">
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white/95 px-3 py-1.5 text-[11px] font-medium text-slate-700 shadow-md backdrop-blur-md">
            {RISK_ORDER.map((slug) => (
              <span key={slug} className="inline-flex items-center gap-1">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: RISK_VISUALS[slug].color }}
                />
                {RISK_VISUALS[slug].label}
              </span>
            ))}
          </div>

          {activeRoute && (
            <div className="pointer-events-auto flex flex-wrap items-center gap-x-2.5 gap-y-0.5 rounded-xl border border-slate-200/90 bg-white/95 px-3 py-1.5 text-[11px] text-slate-700 shadow-md backdrop-blur-md tabular-nums">
              <span className="font-semibold text-slate-900">{activeRoute.name}</span>
              <span className="text-slate-300">|</span>
              <span>{activeRoute.distance_miles.toLocaleString()} mi</span>
              <span className="text-slate-300">|</span>
              <span>{formatDuration(activeRoute.duration_minutes)}</span>
              <span className="text-slate-300">|</span>
              <span>ETA {formatShortTime(activeRoute.eta_utc)}</span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  RISK_VISUALS[activeRoute.risk_summary.max_risk].bg
                } ${RISK_VISUALS[activeRoute.risk_summary.max_risk].text} ${
                  RISK_VISUALS[activeRoute.risk_summary.max_risk].border
                }`}
              >
                {activeRoute.risk_summary.max_risk_label}
              </span>
            </div>
          )}
        </div>

        {/* Empty state overlay before first search */}
        {!tripData && !loading && (
          <div className="pointer-events-none absolute inset-x-4 bottom-6 z-[450] flex justify-center">
            <div className="pointer-events-auto max-w-md rounded-2xl border border-slate-200 bg-white/95 px-5 py-3.5 text-center shadow-lg backdrop-blur-md">
              <p className="text-sm font-semibold text-slate-900">
                Enter your route and load weight to compare 3 weather-scored corridors
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Checkpoints are evaluated at your truck&apos;s ETA along each corridor, paired with
                a 48-hour interactive weather heatmap.
              </p>
            </div>
          </div>
        )}

        {/* Bottom 0-48h Forecast Slider Bar */}
        {tripData?.heatmap && tripData.heatmap.frames.length > 0 && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-[450] flex justify-center">
            <ForecastBar
              heatmap={tripData.heatmap}
              activeRoute={activeRoute}
              forecastHour={forecastHour}
              isPlaying={isPlaying}
              metric={heatmapMetric}
              visible={heatmapVisible}
              onHourChange={(h) => {
                setIsPlaying(false)
                setForecastHour(h)
              }}
              onTogglePlay={() => setIsPlaying((p) => !p)}
              onMetricChange={setHeatmapMetric}
              onToggleVisible={() => setHeatmapVisible((v) => !v)}
            />
          </div>
        )}
      </main>

      <RiskRulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  )
}
