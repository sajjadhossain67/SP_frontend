import { useEffect, useRef } from 'react'
import L from 'leaflet'
import { CorridorHeatmapLayer } from '../lib/heatmapLayer'
import { RISK_VISUALS, formatShortTime, riskColor } from '../lib/risk'
import type {
  CorridorHeatmap,
  HeatmapMetric,
  PlaceSuggestion,
  PlannedRoute,
  RouteCheckpoint,
} from '../types/routing'

interface RouteMapProps {
  origin: PlaceSuggestion | null
  destination: PlaceSuggestion | null
  routes: PlannedRoute[]
  selectedRouteId: string | null
  selectedCheckpointIndex: number | null
  heatmap: CorridorHeatmap | null
  forecastHour: number
  heatmapMetric: HeatmapMetric
  heatmapVisible: boolean
  onSelectRoute: (routeId: string) => void
  onSelectCheckpoint: (cp: RouteCheckpoint) => void
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function buildCheckpointPopup(cp: RouteCheckpoint): string {
  const vis = RISK_VISUALS[cp.risk.level]
  const reasonsHtml = cp.risk.reasons
    .map((r) => `<li style="margin-top:2px;">${escapeHtml(r)}</li>`)
    .join('')

  return `
    <div style="min-width:210px;font-size:12px;color:#0f172a;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
        <strong style="font-size:13px;">Mile ${cp.mile_marker.toFixed(0)}</strong>
        <span style="background:${vis.color};color:#fff;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;">
          ${escapeHtml(vis.label)}
        </span>
      </div>
      <div style="color:#475569;margin-bottom:8px;">
        ETA: <strong style="color:#0f172a;">${escapeHtml(formatShortTime(cp.eta_utc))}</strong>
        &middot; ${escapeHtml(cp.weather.condition)} (${cp.weather.temp_f.toFixed(0)}&deg;F)
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:6px 8px;text-align:center;">
        <div>
          <div style="font-size:10px;color:#64748b;">Wind</div>
          <div style="font-weight:600;">${cp.weather.wind_mph.toFixed(0)} mph</div>
        </div>
        <div>
          <div style="font-size:10px;color:#64748b;">Rain</div>
          <div style="font-weight:600;">${cp.weather.rain_in_hr.toFixed(2)} in/h</div>
        </div>
        <div>
          <div style="font-size:10px;color:#64748b;">Snow</div>
          <div style="font-weight:600;">${cp.weather.snow_in_hr.toFixed(2)} in/h</div>
        </div>
      </div>
      <ul style="margin:8px 0 0 14px;padding:0;color:#334155;font-size:11px;">
        ${reasonsHtml}
      </ul>
    </div>
  `
}

function interpolateTruckPosition(
  route: PlannedRoute,
  targetIsoUtc: string,
): { lat: number; lon: number; mile: number } | null {
  const cps = route.checkpoints
  if (cps.length < 2) return null

  const targetMs = new Date(targetIsoUtc).getTime()
  const startMs = new Date(cps[0].eta_utc).getTime()
  const endMs = new Date(cps[cps.length - 1].eta_utc).getTime()

  if (Number.isNaN(targetMs) || targetMs < startMs || targetMs > endMs) {
    return null
  }

  for (let i = 0; i < cps.length - 1; i++) {
    const t0 = new Date(cps[i].eta_utc).getTime()
    const t1 = new Date(cps[i + 1].eta_utc).getTime()
    if (targetMs >= t0 && targetMs <= t1) {
      const frac = t1 > t0 ? (targetMs - t0) / (t1 - t0) : 0
      return {
        lat: cps[i].lat + (cps[i + 1].lat - cps[i].lat) * frac,
        lon: cps[i].lon + (cps[i + 1].lon - cps[i].lon) * frac,
        mile: cps[i].mile_marker + (cps[i + 1].mile_marker - cps[i].mile_marker) * frac,
      }
    }
  }
  return null
}

function makeEndpointIcon(letter: 'A' | 'B', bg: string): L.DivIcon {
  return L.divIcon({
    className: '',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `<div style="width:28px;height:28px;border-radius:999px;background:${bg};color:#fff;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(15,23,42,0.35);">${letter}</div>`,
  })
}

function makeTruckIcon(): L.DivIcon {
  return L.divIcon({
    className: '',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    html: `<div style="width:32px;height:32px;border-radius:999px;background:#0a3641;color:#fff;display:flex;align-items:center;justify-content:center;border:2.5px solid #fff;box-shadow:0 3px 10px rgba(10,54,65,0.45);"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg></div>`,
  })
}

export function RouteMap({
  origin,
  destination,
  routes,
  selectedRouteId,
  selectedCheckpointIndex,
  heatmap,
  forecastHour,
  heatmapMetric,
  heatmapVisible,
  onSelectRoute,
  onSelectCheckpoint,
}: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const heatmapLayerRef = useRef<CorridorHeatmapLayer | null>(null)
  const routesGroupRef = useRef<L.LayerGroup | null>(null)
  const markersGroupRef = useRef<L.LayerGroup | null>(null)
  const truckMarkerRef = useRef<L.Marker | null>(null)
  const cpMarkersMapRef = useRef<Map<number, L.CircleMarker>>(new Map())

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: [39.5, -96.5],
      zoom: 4,
      zoomControl: false,
      preferCanvas: true,
    })

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      maxZoom: 18,
    }).addTo(map)

    L.control.zoom({ position: 'topright' }).addTo(map)

    const heatLayer = new CorridorHeatmapLayer(null, { opacity: 0.62 })
    heatLayer.addTo(map)

    const routesGroup = L.layerGroup().addTo(map)
    const markersGroup = L.layerGroup().addTo(map)

    mapRef.current = map
    heatmapLayerRef.current = heatLayer
    routesGroupRef.current = routesGroup
    markersGroupRef.current = markersGroup

    return () => {
      map.remove()
      mapRef.current = null
      heatmapLayerRef.current = null
      routesGroupRef.current = null
      markersGroupRef.current = null
      truckMarkerRef.current = null
    }
  }, [])

  // Sync heatmap dataset
  useEffect(() => {
    heatmapLayerRef.current?.setData(heatmap)
  }, [heatmap])

  // Sync heatmap frame, metric, and visibility (fast 60fps canvas redraw)
  useEffect(() => {
    const layer = heatmapLayerRef.current
    if (!layer) return
    layer.setFrame(forecastHour)
    layer.setMetric(heatmapMetric)
    layer.setVisible(heatmapVisible)
  }, [forecastHour, heatmapMetric, heatmapVisible])

  // Fit bounds when a new set of routes arrives
  useEffect(() => {
    const map = mapRef.current
    if (!map || routes.length === 0) return

    const allLatLngs: [number, number][] = []
    for (const r of routes) {
      for (const [lon, lat] of r.geometry) {
        allLatLngs.push([lat, lon])
      }
    }
    if (allLatLngs.length > 0) {
      const bounds = L.latLngBounds(allLatLngs)
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 11 })
    }
  }, [routes])

  // Render routes, risk-colored segments, checkpoints, and origin/destination pins
  useEffect(() => {
    const routesGroup = routesGroupRef.current
    const markersGroup = markersGroupRef.current
    if (!routesGroup || !markersGroup) return

    routesGroup.clearLayers()
    markersGroup.clearLayers()
    cpMarkersMapRef.current.clear()

    // Draw inactive routes underneath first
    for (const route of routes) {
      if (route.id === selectedRouteId) continue
      const latLngs: [number, number][] = route.geometry.map(([lon, lat]) => [lat, lon])
      const line = L.polyline(latLngs, {
        color: '#64748b',
        weight: 4,
        opacity: 0.55,
        dashArray: '7, 7',
      })
      line.bindTooltip(
        `${route.name} (${route.distance_miles} mi · ${route.risk_summary.max_risk_label} max risk)`,
        { sticky: true },
      )
      line.on('click', () => onSelectRoute(route.id))
      line.addTo(routesGroup)
    }

    // Draw selected route with casing + risk-colored segments
    const activeRoute = routes.find((r) => r.id === selectedRouteId) ?? routes[0]
    if (activeRoute) {
      const fullLatLngs: [number, number][] = activeRoute.geometry.map(([lon, lat]) => [lat, lon])

      // Crisp white casing underneath
      L.polyline(fullLatLngs, {
        color: '#ffffff',
        weight: 9,
        opacity: 0.92,
      }).addTo(routesGroup)

      // Color each portion of the geometry by its nearest checkpoint risk
      const cps = activeRoute.checkpoints
      if (cps.length >= 2 && fullLatLngs.length >= 2) {
        const totalPts = fullLatLngs.length
        for (let i = 0; i < cps.length - 1; i++) {
          const startIdx = Math.floor((i / (cps.length - 1)) * (totalPts - 1))
          const endIdx = Math.min(
            totalPts - 1,
            Math.ceil(((i + 1) / (cps.length - 1)) * (totalPts - 1)),
          )
          const slice = fullLatLngs.slice(startIdx, endIdx + 1)
          if (slice.length < 2) continue
          const worstLevel =
            cps[i].risk.score >= cps[i + 1].risk.score ? cps[i].risk.level : cps[i + 1].risk.level
          L.polyline(slice, {
            color: riskColor(worstLevel),
            weight: 5.5,
            opacity: 0.95,
          }).addTo(routesGroup)
        }
      } else {
        L.polyline(fullLatLngs, {
          color: '#0a3641',
          weight: 5.5,
          opacity: 0.95,
        }).addTo(routesGroup)
      }

      // Checkpoint markers
      for (const cp of cps) {
        const isSelected = cp.index === selectedCheckpointIndex
        const color = riskColor(cp.risk.level)
        const marker = L.circleMarker([cp.lat, cp.lon], {
          radius: isSelected ? 8 : cp.risk.score >= 2 ? 6.5 : 5,
          fillColor: color,
          color: '#ffffff',
          weight: isSelected ? 3 : 2,
          fillOpacity: 0.95,
        })
        marker.bindPopup(buildCheckpointPopup(cp), { maxWidth: 280 })
        marker.on('click', () => onSelectCheckpoint(cp))
        marker.addTo(markersGroup)
        cpMarkersMapRef.current.set(cp.index, marker)
      }
    }

    if (origin) {
      L.marker([origin.lat, origin.lon], {
        icon: makeEndpointIcon('A', '#0a3641'),
        zIndexOffset: 500,
      })
        .bindTooltip(`Origin: ${origin.label}`, { direction: 'top', offset: [0, -12] })
        .addTo(markersGroup)
    }

    if (destination) {
      L.marker([destination.lat, destination.lon], {
        icon: makeEndpointIcon('B', '#e84a5f'),
        zIndexOffset: 500,
      })
        .bindTooltip(`Destination: ${destination.label}`, { direction: 'top', offset: [0, -12] })
        .addTo(markersGroup)
    }
  }, [origin, destination, routes, selectedRouteId, selectedCheckpointIndex, onSelectRoute, onSelectCheckpoint])

  // Pan & open popup when a checkpoint is chosen from the sidebar
  useEffect(() => {
    const map = mapRef.current
    if (!map || selectedCheckpointIndex === null) return
    const marker = cpMarkersMapRef.current.get(selectedCheckpointIndex)
    if (marker) {
      map.panTo(marker.getLatLng(), { animate: true, duration: 0.4 })
      marker.openPopup()
    }
  }, [selectedCheckpointIndex])

  // Sync live truck position pin with the 0-48h forecast slider
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const activeRoute = routes.find((r) => r.id === selectedRouteId) ?? routes[0]
    const frame = heatmap?.frames[forecastHour]

    if (!activeRoute || !frame) {
      if (truckMarkerRef.current) {
        truckMarkerRef.current.remove()
        truckMarkerRef.current = null
      }
      return
    }

    const pos = interpolateTruckPosition(activeRoute, frame.time_utc)
    if (!pos) {
      if (truckMarkerRef.current) {
        truckMarkerRef.current.remove()
        truckMarkerRef.current = null
      }
      return
    }

    if (!truckMarkerRef.current) {
      truckMarkerRef.current = L.marker([pos.lat, pos.lon], {
        icon: makeTruckIcon(),
        zIndexOffset: 700,
      }).addTo(map)
    } else {
      truckMarkerRef.current.setLatLng([pos.lat, pos.lon])
    }
    truckMarkerRef.current.bindTooltip(
      `Estimated truck position · Mile ${pos.mile.toFixed(0)}`,
      { direction: 'top', offset: [0, -14] },
    )
  }, [routes, selectedRouteId, heatmap, forecastHour])

  return <div ref={containerRef} className="h-full w-full" />
}
