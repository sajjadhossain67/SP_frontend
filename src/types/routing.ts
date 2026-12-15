export type RiskSlug = 'low' | 'moderate' | 'high' | 'severe' | 'no_travel'

export type SamplingInterval = 10 | 25 | 50

export type HeatmapMetric = 'risk' | 'wind' | 'rain' | 'snow'

export interface PlaceSuggestion {
  lat: number
  lon: number
  label: string
}

export interface CheckpointWeather {
  wind_mph: number
  wind_gust_mph: number
  rain_in_hr: number
  snow_in_hr: number
  temp_f: number
  weather_code: number
  condition: string
}

export interface CheckpointRisk {
  level: RiskSlug
  label: string
  score: number
  wind_level: RiskSlug
  rain_level: RiskSlug
  snow_level: RiskSlug
  load_escalated: boolean
  reasons: string[]
}

export interface RouteCheckpoint {
  index: number
  lat: number
  lon: number
  mile_marker: number
  segment_miles: number
  elapsed_minutes: number
  eta_utc: string
  weather: CheckpointWeather
  risk: CheckpointRisk
}

export interface RouteRiskSummary {
  max_risk: RiskSlug
  max_risk_label: string
  max_risk_score: number
  average_risk: number
  miles_by_risk: Record<RiskSlug, number>
  no_travel_miles: number
  severe_miles: number
  high_miles: number
  moderate_miles: number
  low_miles: number
  load_escalation_count: number
  total_miles: number
}

export interface PlannedRoute {
  id: string
  name: string
  corridor_summary: string
  distance_miles: number
  duration_minutes: number
  eta_utc: string
  geometry: [number, number][]
  checkpoints: RouteCheckpoint[]
  risk_summary: RouteRiskSummary
  rank: number
  recommended: boolean
  recommendation_reason: string | null
}

export interface HeatmapFrame {
  hour_offset: number
  time_utc: string
  risk: number[]
  wind: number[]
  rain: number[]
  snow: number[]
}

export interface CorridorHeatmap {
  start_utc: string
  hours: number
  bounds: {
    south: number
    north: number
    west: number
    east: number
    cell_radius_miles?: number
  }
  points: [number, number][]
  frames: HeatmapFrame[]
}

export interface TripPlanResponse {
  trip: {
    origin: PlaceSuggestion
    destination: PlaceSuggestion
    departure_utc: string
    load_weight_lb: number
    interval_miles: SamplingInterval
  }
  routes: PlannedRoute[]
  recommended_route_id: string | null
  heatmap: CorridorHeatmap
}

export interface TripPlanPayload {
  origin: string
  origin_lat?: number | null
  origin_lon?: number | null
  destination: string
  destination_lat?: number | null
  destination_lon?: number | null
  departure_time: string
  load_weight_lb: number
  interval_miles: SamplingInterval
}
