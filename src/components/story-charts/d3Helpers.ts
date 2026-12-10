import { useEffect, useState, type RefObject } from "react"
import type * as d3 from "d3"
import { NAVY_SEQUENTIAL_SCALE } from "@/lib/colors"
import { formatNumberPtBr, PT_BR_TIME_LOCALE } from "@/lib/locale"

// ======================================================
// 1. RESPONSIVE CHART SIZE & REDUCED MOTION
// ======================================================

export interface ChartSize {
  width: number
  height: number
}

export function useChartSize(
  ref: RefObject<HTMLElement | null>,
  fallback: ChartSize = { width: 800, height: 420 },
): ChartSize {
  const [size, setSize] = useState<ChartSize>(fallback)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === "undefined") return

    const update = () => {
      const rect = el.getBoundingClientRect()
      const width = Math.max(0, Math.round(rect.width))
      const height = Math.max(0, Math.round(rect.height))
      if (width > 0 && height > 0) {
        setSize((prev) =>
          prev.width === width && prev.height === height ? prev : { width, height },
        )
      }
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])

  return size
}

export function getTransitionMs(defaultMs = 500): number {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return defaultMs
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : defaultMs
}

// ======================================================
// 2. BRAZILIAN PORTUGUESE NUMBER & DATE FORMATTERS
// ======================================================

const PT_MONTHS = PT_BR_TIME_LOCALE.shortMonths

// Number formatting goes through the shared pt-BR d3.formatLocale (src/lib/locale.ts, V-15).
export function formatInt(value: number): string {
  return formatNumberPtBr(",.0f", Math.round(value))
}

export function formatDecimal(value: number, decimals = 1): string {
  return formatNumberPtBr(`.${decimals}f`, value)
}

export function formatCompact(value: number): string {
  if (value >= 1e6 && Math.abs((value / 1e6) * 10 - Math.round((value / 1e6) * 10)) < 1e-9) {
    return `${formatDecimal(value / 1e6, value % 1e6 === 0 ? 0 : 1)} mi`
  }
  if (value >= 1e6) return `${formatDecimal(value / 1e6, 2)} mi`
  if (value >= 1e5) return `${Math.round(value / 1e3)} mil`
  if (value >= 1e3) return `${formatDecimal(value / 1e3, 1).replace(/,0$/, "")} mil`
  return String(Math.round(value))
}

export function formatDuration(hours: number): string {
  if (hours < 1 / 60) return `${Math.round(hours * 3600)} s`
  if (hours < 1) return `${Math.round(hours * 60)} min`
  if (hours < 24) return `${formatDecimal(hours, 1)} h`
  return `${formatDecimal(hours / 24, 1)} dias`
}

export function formatPercent(value: number, decimals = 1): string {
  return `${formatDecimal(value, decimals)}%`
}

export function formatMonthLabel(isoMonth: string): string {
  const monthNum = Number(isoMonth.slice(5, 7))
  const label = PT_MONTHS[monthNum - 1] ?? isoMonth.slice(5, 7)
  return `${label}/${isoMonth.slice(2, 4)}`
}

export function formatDateBR(isoDate: string): string {
  return `${isoDate.slice(8, 10)}/${isoDate.slice(5, 7)}/${isoDate.slice(0, 4)}`
}

export function formatStars(stars: number): string {
  if (stars >= 1000) {
    return `${formatDecimal(stars / 1000, stars >= 1e4 ? 0 : 1).replace(/,0$/, "")} mil★`
  }
  return `${stars}★`
}

// ======================================================
// 3. AXIS, HEATMAP & SVG PATTERN HELPERS
// ======================================================

export function niceStep(max: number, divisions = 4): number {
  if (max <= 0) return 1
  const raw = max / divisions
  const pow = Math.pow(10, Math.floor(Math.log10(raw)))
  const factor = [1, 2, 2.5, 5, 10].find((k) => k * pow >= raw) ?? 10
  return factor * pow
}

export function heatBucket(value: number, max: number): number {
  if (value <= 0 || max <= 0) return -1
  return Math.min(4, Math.floor(Math.sqrt(value / max) * 5))
}

export function heatColor(bucket: number): string {
  if (bucket < 0) return "transparent"
  return NAVY_SEQUENTIAL_SCALE[Math.min(bucket + 1, NAVY_SEQUENTIAL_SCALE.length - 1)]
}

/**
 * Ensures a reusable diagonal hatch `<pattern>` exists inside `<defs>` of a D3 SVG.
 */
export function ensureDiagonalHatchPattern(
  svg: d3.Selection<SVGSVGElement, unknown, null, undefined>,
  id: string,
  foregroundColor: string,
  backgroundColor: string,
  stripeWidth = 6,
  gapWidth = 4,
): string {
  let defs = svg.select<SVGDefsElement>("defs")
  if (defs.empty()) {
    defs = svg.insert("defs", ":first-child")
  }
  const period = stripeWidth + gapWidth
  let pattern = defs.select<SVGPatternElement>(`#${id}`)
  if (pattern.empty()) {
    pattern = defs
      .append("pattern")
      .attr("id", id)
      .attr("patternUnits", "userSpaceOnUse")
      .attr("width", period)
      .attr("height", period)
      .attr("patternTransform", "rotate(45)")
    pattern.append("rect").attr("class", "hatch-bg")
    pattern.append("rect").attr("class", "hatch-fg")
  }
  pattern
    .select(".hatch-bg")
    .attr("width", period)
    .attr("height", period)
    .attr("fill", backgroundColor)
  pattern
    .select(".hatch-fg")
    .attr("width", stripeWidth)
    .attr("height", period)
    .attr("fill", foregroundColor)
  return `url(#${id})`
}
