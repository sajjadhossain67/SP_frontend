import type { RiskSlug } from '../types/routing'

export interface RiskVisual {
  label: string
  color: string
  bg: string
  text: string
  border: string
  dot: string
}

export const RISK_VISUALS: Record<RiskSlug, RiskVisual> = {
  low: {
    label: 'Low',
    color: '#16a34a',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
  },
  moderate: {
    label: 'Moderate',
    color: '#eab308',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    dot: 'bg-amber-400',
  },
  high: {
    label: 'High',
    color: '#f97316',
    bg: 'bg-orange-50',
    text: 'text-orange-800',
    border: 'border-orange-200',
    dot: 'bg-orange-500',
  },
  severe: {
    label: 'Severe',
    color: '#dc2626',
    bg: 'bg-red-50',
    text: 'text-red-800',
    border: 'border-red-200',
    dot: 'bg-red-600',
  },
  no_travel: {
    label: 'No Travel',
    color: '#7e22ce',
    bg: 'bg-purple-50',
    text: 'text-purple-900',
    border: 'border-purple-200',
    dot: 'bg-purple-700',
  },
}

export const RISK_ORDER: RiskSlug[] = ['low', 'moderate', 'high', 'severe', 'no_travel']

export function riskColor(slug: RiskSlug): string {
  return RISK_VISUALS[slug]?.color ?? '#16a34a'
}

export function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes))
  const hrs = Math.floor(total / 60)
  const mins = total % 60
  if (hrs === 0) return `${mins}m`
  if (mins === 0) return `${hrs}h`
  return `${hrs}h ${mins}m`
}

export function formatShortTime(isoUtc: string): string {
  const d = new Date(isoUtc)
  if (Number.isNaN(d.getTime())) return isoUtc
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatClockOnly(isoUtc: string): string {
  const d = new Date(isoUtc)
  if (Number.isNaN(d.getTime())) return isoUtc
  return d.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function toLocalDateTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}
