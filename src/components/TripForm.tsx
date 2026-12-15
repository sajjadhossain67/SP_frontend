import { ArrowUpDown, Calendar, Loader2, Navigation, Scale } from 'lucide-react'
import { LocationInput } from './LocationInput'
import type { PlaceSuggestion, SamplingInterval } from '../types/routing'

interface TripFormProps {
  originText: string
  originPlace: PlaceSuggestion | null
  destText: string
  destPlace: PlaceSuggestion | null
  departureLocal: string
  loadWeightLb: number
  intervalMiles: SamplingInterval
  loading: boolean
  error: string | null
  onOriginTextChange: (val: string) => void
  onOriginPlaceChange: (place: PlaceSuggestion | null) => void
  onDestTextChange: (val: string) => void
  onDestPlaceChange: (place: PlaceSuggestion | null) => void
  onSwapLocations: () => void
  onDepartureChange: (val: string) => void
  onLoadWeightChange: (val: number) => void
  onIntervalChange: (val: SamplingInterval) => void
  onApplyPreset: (origin: string, destination: string, weight: number) => void
  onSubmit: (e: React.FormEvent) => void
}

const WEIGHT_PRESETS = [
  { label: '15k', value: 15000 },
  { label: '35k', value: 35000 },
  { label: '45k', value: 45000 },
  { label: '80k', value: 80000 },
]

const INTERVAL_OPTIONS: SamplingInterval[] = [10, 25, 50]

const CORRIDOR_PRESETS = [
  { label: 'Chicago -> Denver', origin: 'Chicago, IL', dest: 'Denver, CO', weight: 42000 },
  { label: 'Seattle -> Salt Lake', origin: 'Seattle, WA', dest: 'Salt Lake City, UT', weight: 36000 },
  { label: 'Dallas -> Atlanta', origin: 'Dallas, TX', dest: 'Atlanta, GA', weight: 48000 },
]

export function TripForm({
  originText,
  originPlace,
  destText,
  destPlace,
  departureLocal,
  loadWeightLb,
  intervalMiles,
  loading,
  error,
  onOriginTextChange,
  onOriginPlaceChange,
  onDestTextChange,
  onDestPlaceChange,
  onSwapLocations,
  onDepartureChange,
  onLoadWeightChange,
  onIntervalChange,
  onApplyPreset,
  onSubmit,
}: TripFormProps) {
  const loadRuleNotice =
    loadWeightLb > 40000
      ? 'Heavy load (>40k lb): 35-44 mph wind -> Severe, 45+ mph -> No Travel'
      : loadWeightLb > 30000
        ? 'Mid-heavy load (>30k lb): 45-54 mph wind -> No Travel'
        : 'Standard thresholds: >=55 mph wind -> No Travel'

  return (
    <form onSubmit={onSubmit} className="space-y-3.5">
      <div className="relative space-y-2.5">
        <LocationInput
          id="origin-input"
          label="Origin"
          placeholder="City, state or lat, lon"
          value={originText}
          selectedPlace={originPlace}
          accentColor="#0a3641"
          onChangeText={onOriginTextChange}
          onSelectPlace={onOriginPlaceChange}
        />

        <button
          type="button"
          onClick={onSwapLocations}
          title="Swap origin and destination"
          className="absolute right-2 top-[52px] z-10 rounded-full border border-slate-200 bg-white p-1.5 text-slate-500 shadow-xs hover:border-slate-300 hover:text-slate-800 transition"
        >
          <ArrowUpDown className="h-3.5 w-3.5" />
        </button>

        <LocationInput
          id="destination-input"
          label="Destination"
          placeholder="City, state or lat, lon"
          value={destText}
          selectedPlace={destPlace}
          accentColor="#e84a5f"
          onChangeText={onDestTextChange}
          onSelectPlace={onDestPlaceChange}
        />
      </div>

      <div>
        <label
          htmlFor="departure-input"
          className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1"
        >
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          Departure Date &amp; Time
        </label>
        <input
          id="departure-input"
          type="datetime-local"
          value={departureLocal}
          onChange={(e) => onDepartureChange(e.target.value)}
          required
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0a3641] focus:outline-none focus:ring-2 focus:ring-[#0a3641]/15 transition"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label
            htmlFor="weight-input"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-600"
          >
            <Scale className="h-3.5 w-3.5 text-slate-400" />
            Load Weight (lb)
          </label>
          <div className="flex items-center gap-1">
            {WEIGHT_PRESETS.map((p) => {
              const active = loadWeightLb === p.value
              return (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => onLoadWeightChange(p.value)}
                  className={`rounded px-1.5 py-0.5 text-[11px] font-medium transition ${
                    active
                      ? 'bg-[#0a3641] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              )
            })}
          </div>
        </div>
        <input
          id="weight-input"
          type="number"
          min={0}
          max={120000}
          step={500}
          value={Number.isNaN(loadWeightLb) ? '' : loadWeightLb}
          onChange={(e) => onLoadWeightChange(Math.max(0, Number(e.target.value) || 0))}
          required
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-[#0a3641] focus:outline-none focus:ring-2 focus:ring-[#0a3641]/15 transition"
        />
        <p className="mt-1 text-[11px] text-slate-500">{loadRuleNotice}</p>
      </div>

      <div>
        <span className="block text-xs font-medium text-slate-600 mb-1">
          Weather Sampling Interval
        </span>
        <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-slate-100 p-1">
          {INTERVAL_OPTIONS.map((mi) => {
            const active = intervalMiles === mi
            return (
              <button
                key={mi}
                type="button"
                onClick={() => onIntervalChange(mi)}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-white text-[#0a3641] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Every {mi} mi
              </button>
            )
          })}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0a3641] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#0d4856] disabled:opacity-60 transition cursor-pointer"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Analyzing Weather &amp; Routes...
          </>
        ) : (
          <>
            <Navigation className="h-4 w-4" />
            Find Safest Routes
          </>
        )}
      </button>

      <div className="pt-1">
        <span className="block text-[11px] font-medium text-slate-400 mb-1.5">
          Quick sample corridors
        </span>
        <div className="flex flex-wrap gap-1.5">
          {CORRIDOR_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onApplyPreset(preset.origin, preset.dest, preset.weight)}
              className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-[#0a3641]/40 hover:bg-white hover:text-[#0a3641] transition"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </form>
  )
}
