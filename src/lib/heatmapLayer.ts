import L from 'leaflet'
import type { CorridorHeatmap, HeatmapMetric } from '../types/routing'

interface HeatmapLayerOptions {
  opacity?: number
  metric?: HeatmapMetric
  hourIndex?: number
  visible?: boolean
}

/**
 * Custom HTML5 Canvas Leaflet layer for rendering the 0-48h corridor weather
 * heatmap at 60fps. All frames live in memory, so scrubbing the forecast slider
 * redraws directly on the canvas with zero network or DOM churn.
 */
export class CorridorHeatmapLayer extends L.Layer {
  private canvas: HTMLCanvasElement | null = null
  private mapRef: L.Map | null = null
  private data: CorridorHeatmap | null = null
  private metric: HeatmapMetric = 'risk'
  private hourIndex = 0
  private opacity = 0.62
  private visible = true
  private rafId: number | null = null

  constructor(data: CorridorHeatmap | null, options: HeatmapLayerOptions = {}) {
    super()
    this.data = data
    if (options.opacity !== undefined) this.opacity = options.opacity
    if (options.metric !== undefined) this.metric = options.metric
    if (options.hourIndex !== undefined) this.hourIndex = options.hourIndex
    if (options.visible !== undefined) this.visible = options.visible
  }

  onAdd(map: L.Map): this {
    this.mapRef = map
    const canvas = L.DomUtil.create('canvas', 'leaflet-corridor-heatmap-layer') as HTMLCanvasElement
    canvas.style.position = 'absolute'
    canvas.style.top = '0'
    canvas.style.left = '0'
    canvas.style.pointerEvents = 'none'
    canvas.style.zIndex = '250'
    this.canvas = canvas

    const pane = map.getPane('overlayPane')
    pane?.appendChild(canvas)

    map.on('move zoom viewreset resize', this.scheduleDraw, this)
    this.scheduleDraw()
    return this
  }

  onRemove(map: L.Map): this {
    map.off('move zoom viewreset resize', this.scheduleDraw, this)
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas)
    }
    this.canvas = null
    this.mapRef = null
    return this
  }

  setData(data: CorridorHeatmap | null): void {
    this.data = data
    this.scheduleDraw()
  }

  setFrame(hourIndex: number): void {
    this.hourIndex = hourIndex
    this.scheduleDraw()
  }

  setMetric(metric: HeatmapMetric): void {
    this.metric = metric
    this.scheduleDraw()
  }

  setOpacity(opacity: number): void {
    this.opacity = Math.max(0, Math.min(1, opacity))
    this.scheduleDraw()
  }

  setVisible(visible: boolean): void {
    this.visible = visible
    this.scheduleDraw()
  }

  private scheduleDraw = (): void => {
    if (this.rafId !== null) return
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null
      this.draw()
    })
  }

  private draw(): void {
    const map = this.mapRef
    const canvas = this.canvas
    if (!map || !canvas) return

    const size = map.getSize()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const targetW = Math.max(1, Math.floor(size.x * dpr))
    const targetH = Math.max(1, Math.floor(size.y * dpr))

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW
      canvas.height = targetH
      canvas.style.width = `${size.x}px`
      canvas.style.height = `${size.y}px`
    }

    const topLeft = map.containerPointToLayerPoint([0, 0])
    L.DomUtil.setPosition(canvas, topLeft)

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.save()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, size.x, size.y)

    if (!this.visible || !this.data || this.data.points.length === 0 || this.data.frames.length === 0) {
      ctx.restore()
      return
    }

    const clampedHour = Math.max(0, Math.min(this.data.frames.length - 1, this.hourIndex))
    const frame = this.data.frames[clampedHour]
    const values = frame[this.metric]
    const points = this.data.points

    // Scale blob radius to match corridor grid spacing in current map zoom
    const cellMiles = this.data.bounds?.cell_radius_miles ?? 35
    const centerLat = ((this.data.bounds?.north ?? 40) + (this.data.bounds?.south ?? 40)) / 2
    const metersPerPixel =
      (156543.03392 * Math.cos((centerLat * Math.PI) / 180)) / Math.pow(2, map.getZoom())
    const radiusPx = Math.max(22, Math.min(130, (cellMiles * 1609.344 * 0.92) / Math.max(1, metersPerPixel)))

    ctx.globalAlpha = this.opacity

    for (let i = 0; i < points.length; i++) {
      const val = values[i] ?? 0
      const [lat, lon] = points[i]
      const pt = map.latLngToContainerPoint([lat, lon])

      if (
        pt.x < -radiusPx ||
        pt.x > size.x + radiusPx ||
        pt.y < -radiusPx ||
        pt.y > size.y + radiusPx
      ) {
        continue
      }

      const color = this.colorForValue(val)
      if (!color) continue

      const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, radiusPx)
      grad.addColorStop(0, color.inner)
      grad.addColorStop(0.52, color.mid)
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)')

      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, radiusPx, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.restore()
  }

  private colorForValue(val: number): { inner: string; mid: string } | null {
    if (this.metric === 'risk') {
      if (val >= 4) return { inner: 'rgba(126, 34, 206, 0.82)', mid: 'rgba(126, 34, 206, 0.36)' }
      if (val >= 3) return { inner: 'rgba(220, 38, 38, 0.78)', mid: 'rgba(220, 38, 38, 0.34)' }
      if (val >= 2) return { inner: 'rgba(249, 115, 22, 0.72)', mid: 'rgba(249, 115, 22, 0.30)' }
      if (val >= 1) return { inner: 'rgba(234, 179, 8, 0.62)', mid: 'rgba(234, 179, 8, 0.24)' }
      return { inner: 'rgba(34, 197, 94, 0.30)', mid: 'rgba(34, 197, 94, 0.11)' }
    }

    if (this.metric === 'wind') {
      if (val >= 55) return { inner: 'rgba(126, 34, 206, 0.82)', mid: 'rgba(126, 34, 206, 0.35)' }
      if (val >= 45) return { inner: 'rgba(220, 38, 38, 0.76)', mid: 'rgba(220, 38, 38, 0.32)' }
      if (val >= 35) return { inner: 'rgba(249, 115, 22, 0.70)', mid: 'rgba(249, 115, 22, 0.28)' }
      if (val >= 25) return { inner: 'rgba(234, 179, 8, 0.60)', mid: 'rgba(234, 179, 8, 0.22)' }
      if (val >= 12) return { inner: 'rgba(56, 189, 248, 0.36)', mid: 'rgba(56, 189, 248, 0.12)' }
      return { inner: 'rgba(34, 197, 94, 0.22)', mid: 'rgba(34, 197, 94, 0.08)' }
    }

    if (this.metric === 'rain') {
      if (val > 1.0) return { inner: 'rgba(126, 34, 206, 0.85)', mid: 'rgba(126, 34, 206, 0.36)' }
      if (val >= 0.5) return { inner: 'rgba(29, 78, 216, 0.80)', mid: 'rgba(29, 78, 216, 0.34)' }
      if (val >= 0.25) return { inner: 'rgba(37, 99, 235, 0.70)', mid: 'rgba(37, 99, 235, 0.28)' }
      if (val >= 0.1) return { inner: 'rgba(56, 189, 248, 0.62)', mid: 'rgba(56, 189, 248, 0.24)' }
      if (val > 0.01) return { inner: 'rgba(125, 211, 252, 0.42)', mid: 'rgba(125, 211, 252, 0.15)' }
      return null
    }

    // snow
    if (val > 3.0) return { inner: 'rgba(126, 34, 206, 0.85)', mid: 'rgba(126, 34, 206, 0.38)' }
    if (val >= 2.0) return { inner: 'rgba(99, 102, 241, 0.80)', mid: 'rgba(99, 102, 241, 0.34)' }
    if (val >= 1.0) return { inner: 'rgba(129, 140, 248, 0.70)', mid: 'rgba(129, 140, 248, 0.28)' }
    if (val >= 0.5) return { inner: 'rgba(165, 180, 252, 0.62)', mid: 'rgba(165, 180, 252, 0.24)' }
    if (val > 0.02) return { inner: 'rgba(199, 210, 254, 0.46)', mid: 'rgba(199, 210, 254, 0.16)' }
    return null
  }
}
