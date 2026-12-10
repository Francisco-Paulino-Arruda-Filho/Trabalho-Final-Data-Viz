/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/refs */

import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import { VegaEmbed } from "react-vega"
import type { View } from "vega"

import { getHoveredAgent, subscribeHoveredAgent } from "@/context/hoverStore"
import { PT_BR_VEGA_LOCALE } from "@/lib/locale"

// ======================================================
// 1. TYPES
// ======================================================

export type VegaChartTheme = "navy" | "light"

interface Props {
  spec: any

  renderer?: "svg" | "canvas"

  /** Visual theme applied to Vega-Lite axes, grids, titles, and legends. Defaults to "navy". */
  theme?: VegaChartTheme

  // Click on chart elements
  onClick?: (datum: any | null, item: any | null) => void

  // Hover on chart elements
  onHover?: (datum: any | null, item: any | null) => void

  // Outgoing Vega signals (e.g. brush)
  signals?: Record<string, (value: any) => void>

  /**
   * Incoming signal values pushed into Vega (e.g. focusAgents)
   * via view.signal(...) without recreating the view.
   */
  signalValues?: Record<string, unknown>

  /**
   * Name of the Vega param that receives the globally hovered agent.
   */
  hoverSignal?: string
}

// ======================================================
// 2. THEME CONFIGURATIONS
// ======================================================

export const NAVY_VEGA_CONFIG = {
  font: "Inter, system-ui, -apple-system, sans-serif",
  background: "transparent",
  view: {
    stroke: null,
  },
  title: {
    font: "Space Grotesk, Inter, system-ui, sans-serif",
    color: "#FFFFFF",
    subtitleColor: "#C9D1E2",
    fontSize: 16,
    fontWeight: 700,
  },
  axis: {
    labelColor: "#C9D1E2",
    labelFontSize: 13,
    titleColor: "#FFFFFF",
    titleFont: "Space Grotesk, Inter, system-ui, sans-serif",
    titleFontSize: 13,
    titleFontWeight: 600,
    gridColor: "rgba(255, 255, 255, 0.14)",
    domainColor: "#58678A",
    tickColor: "#58678A",
  },
  legend: {
    labelColor: "#E8ECF4",
    labelFontSize: 13,
    titleColor: "#FFFFFF",
    titleFont: "Space Grotesk, Inter, system-ui, sans-serif",
    titleFontSize: 13,
    symbolType: "circle",
  },
  header: {
    labelColor: "#E8ECF4",
    labelFontSize: 13,
    titleColor: "#FFFFFF",
    titleFontSize: 13,
  },
}

export const LIGHT_VEGA_CONFIG = {
  font: "Inter, system-ui, -apple-system, sans-serif",
  background: null,
  view: {
    stroke: null,
  },
  axis: {
    labelColor: "#334155",
    labelFontSize: 12,
    titleColor: "#1B2340",
    titleFontSize: 12,
    titleFontWeight: 500,
    gridColor: "#e6eaee",
    domainColor: "#9aa5b1",
    tickColor: "#9aa5b1",
  },
  legend: {
    labelColor: "#334155",
    labelFontSize: 12,
    titleColor: "#1B2340",
    titleFontSize: 12,
    symbolType: "circle",
  },
}

/** Theme config plus the shared pt-BR locale (V-15): one configuration point for all charts. */
export function getVegaThemeConfig(theme: VegaChartTheme = "navy") {
  const base = theme === "light" ? LIGHT_VEGA_CONFIG : NAVY_VEGA_CONFIG
  return { ...base, locale: PT_BR_VEGA_LOCALE }
}

/** Wraps a chart spec with schema, autosize, theme config and the pt-BR locale. */
export function buildVegaFullSpec(spec: any, theme: VegaChartTheme = "navy") {
  const baseConfig = getVegaThemeConfig(theme)
  const specConfig = spec.config ?? {}
  return {
    $schema: "https://vega.github.io/schema/vega-lite/v6.json",
    autosize: {
      type: "fit",
      contains: "padding",
    },
    ...spec,
    config: {
      ...baseConfig,
      ...specConfig,
      axis: {
        ...baseConfig.axis,
        ...(specConfig.axis ?? {}),
      },
      legend: {
        ...baseConfig.legend,
        ...(specConfig.legend ?? {}),
      },
      locale: PT_BR_VEGA_LOCALE,
    },
  }
}

// ======================================================
// 3. SIGNAL APPLICATION
// ======================================================

function applySignals(view: View, values: Record<string, unknown>) {
  let changed = false

  Object.entries(values).forEach(([name, value]) => {
    try {
      view.signal(name, value)
      changed = true
    } catch {
      console.warn(`Spec does not declare signal: ${name}`)
    }
  })

  if (!changed) return

  try {
    view.run()
  } catch {
    // View may have been finalized while swapping specs.
  }
}

// ======================================================
// 4. COMPONENT
// ======================================================

export default function VegaChart({
  spec,
  renderer = "svg",
  theme = "navy",
  onClick,
  onHover,
  signals,
  signalValues,
  hoverSignal,
}: Props) {
  const clickRef = useRef(onClick)
  const hoverRef = useRef(onHover)
  const signalsRef = useRef(signals)
  const signalValuesRef = useRef(signalValues)
  const hoverSignalRef = useRef(hoverSignal)

  const viewRef = useRef<View | null>(null)
  const [embedError, setEmbedError] = useState<string | null>(null)

  clickRef.current = onClick
  hoverRef.current = onHover
  signalsRef.current = signals
  signalValuesRef.current = signalValues
  hoverSignalRef.current = hoverSignal

  const fullSpec = useMemo(() => buildVegaFullSpec(spec, theme), [spec, theme])

  const options = useMemo(
    () => ({
      actions: false,
      renderer,
      mode: "vega-lite" as const,
    }),
    [renderer],
  )

  const currentInputs = useCallback(() => {
    const inputs: Record<string, unknown> = {
      ...(signalValuesRef.current ?? {}),
    }

    if (hoverSignalRef.current) {
      inputs[hoverSignalRef.current] = getHoveredAgent()
    }

    return inputs
  }, [])

  const signalValuesKey = JSON.stringify(signalValues ?? {})

  useEffect(() => {
    const view = viewRef.current
    if (!view) return

    applySignals(view, currentInputs())
  }, [signalValuesKey, currentInputs])

  useEffect(() => {
    if (!hoverSignal) return

    return subscribeHoveredAgent((agent) => {
      const view = viewRef.current
      if (!view) return

      applySignals(view, { [hoverSignal]: agent })
    })
  }, [hoverSignal])

  useEffect(
    () => () => {
      viewRef.current = null
    },
    [],
  )

  const handleNewView = useCallback(
    (result: any) => {
      const view = result?.view as View | undefined

      if (!view) {
        viewRef.current = null
        setEmbedError("O Vega não retornou uma visualização válida.")
        return
      }

      viewRef.current = view
      setEmbedError(null)
      applySignals(view, currentInputs())

      view.addEventListener("click", (_event: any, item: any) => {
        clickRef.current?.(item?.datum ?? null, item ?? null)
      })

      view.addEventListener("mouseover", (_event: any, item: any) => {
        hoverRef.current?.(item?.datum ?? null, item ?? null)
      })

      Object.keys(signalsRef.current ?? {}).forEach((name) => {
        try {
          view.addSignalListener(name, (_name: string, value: any) => {
            signalsRef.current?.[name]?.(value)
          })
        } catch {
          console.warn(`Could not register signal listener: ${name}`)
        }
      })
    },
    [currentInputs],
  )

  const handleMouseLeave = useCallback(() => {
    hoverRef.current?.(null, null)
  }, [])

  const handleError = useCallback((error: unknown) => {
    console.error("Failed to render Vega-Lite chart:", error)
    setEmbedError(error instanceof Error ? error.message : String(error))
  }, [])

  return (
    <div className="vega-chart-container" onMouseLeave={handleMouseLeave}>
      {embedError && (
        <div className="chart-error">
          <strong>Não foi possível renderizar o gráfico.</strong>
          <p>{embedError}</p>
          <small>Consulte o console do navegador para mais detalhes.</small>
        </div>
      )}

      <VegaEmbed spec={fullSpec} options={options} onEmbed={handleNewView} onError={handleError} />
    </div>
  )
}
