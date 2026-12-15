import { useEffect, useRef, useState } from 'react'
import { Loader2, MapPin, X } from 'lucide-react'
import { searchLocations } from '../lib/api'
import type { PlaceSuggestion } from '../types/routing'

interface LocationInputProps {
  id: string
  label: string
  placeholder: string
  value: string
  selectedPlace: PlaceSuggestion | null
  accentColor: string
  onChangeText: (text: string) => void
  onSelectPlace: (place: PlaceSuggestion | null) => void
}

export function LocationInput({
  id,
  label,
  placeholder,
  value,
  selectedPlace,
  accentColor,
  onChangeText,
  onSelectPlace,
}: LocationInputProps) {
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  useEffect(() => {
    const trimmed = value.trim()
    if (trimmed.length < 2 || (selectedPlace && selectedPlace.label === trimmed)) {
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setLoading(true)
      try {
        const res = await searchLocations(trimmed, controller.signal)
        setSuggestions(res)
        setOpen(res.length > 0)
      } catch {
        // Ignore aborted requests
      } finally {
        setLoading(false)
      }
    }, 280)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [value, selectedPlace])

  return (
    <div ref={containerRef} className="relative">
      <label htmlFor={id} className="block text-xs font-medium text-slate-600 mb-1">
        {label}
      </label>
      <div className="relative flex items-center">
        <span
          className="absolute left-3 h-2.5 w-2.5 rounded-full ring-2 ring-white shadow-xs"
          style={{ backgroundColor: accentColor }}
        />
        <input
          id={id}
          type="text"
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true)
          }}
          onChange={(e) => {
            const next = e.target.value
            onChangeText(next)
            if (selectedPlace) onSelectPlace(null)
            if (next.trim().length < 2) {
              setSuggestions([])
              setOpen(false)
            }
          }}
          className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-8 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0a3641] focus:outline-none focus:ring-2 focus:ring-[#0a3641]/15 transition"
        />
        {loading ? (
          <Loader2 className="absolute right-2.5 h-4 w-4 animate-spin text-slate-400" />
        ) : value ? (
          <button
            type="button"
            aria-label={`Clear ${label}`}
            onClick={() => {
              onChangeText('')
              onSelectPlace(null)
              setSuggestions([])
              setOpen(false)
            }}
            className="absolute right-2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      {open && suggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute z-50 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg"
        >
          {suggestions.map((item) => (
            <li key={`${item.lat},${item.lon},${item.label}`}>
              <button
                type="button"
                onClick={() => {
                  onSelectPlace(item)
                  onChangeText(item.label)
                  setOpen(false)
                }}
                className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 transition"
              >
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
