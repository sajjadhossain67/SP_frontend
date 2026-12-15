import type { PlaceSuggestion, TripPlanPayload, TripPlanResponse } from '../types/routing'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

function apiUrl(path: string): string {
  return `${API_BASE}${path}`
}

export async function searchLocations(
  query: string,
  signal?: AbortSignal,
): Promise<PlaceSuggestion[]> {
  const trimmed = query.trim()
  if (trimmed.length < 2) return []

  const url = apiUrl(`/api/geocode/?q=${encodeURIComponent(trimmed)}&limit=5`)
  const res = await fetch(url, { signal })
  if (!res.ok) return []

  const data = (await res.json()) as { results?: PlaceSuggestion[] }
  return data.results ?? []
}

export async function planTrip(
  payload: TripPlanPayload,
  signal?: AbortSignal,
): Promise<TripPlanResponse> {
  const res = await fetch(apiUrl('/api/plan/'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  })

  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg =
      typeof body?.error === 'string'
        ? body.error
        : 'Unable to calculate weather-aware routes right now.'
    throw new Error(msg)
  }

  return body as TripPlanResponse
}
