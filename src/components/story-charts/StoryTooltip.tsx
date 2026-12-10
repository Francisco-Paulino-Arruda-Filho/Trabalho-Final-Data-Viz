import type { CSSProperties } from "react"

export interface StoryTooltipProps {
  text: string | null
  x: number
  y: number
  containerWidth?: number
  targetHeight?: number
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/**
 * Accessible dark-navy tooltip with #F2C14E ring, clamped inside its plot container.
 */
export function StoryTooltip({
  text,
  x,
  y,
  containerWidth = 600,
  targetHeight = 0,
}: StoryTooltipProps) {
  if (!text) return null

  const longestLine = Math.max(...text.split("\n").map((line) => line.length))
  const estimatedWidth = Math.min(480, Math.max(120, containerWidth - 8), longestLine * 8.6 + 30)
  const clampedX = clamp(
    x,
    estimatedWidth / 2 + 4,
    Math.max(estimatedWidth / 2 + 4, containerWidth - estimatedWidth / 2 - 4),
  )
  const showAbove = y > 110
  const showInside = !showAbove && targetHeight > 150
  const top = showAbove ? y - 10 : showInside ? y + 24 : y + targetHeight + 10

  const style: CSSProperties = {
    left: `${clampedX}px`,
    top: `${top}px`,
    maxWidth: `${Math.max(180, Math.round(containerWidth - 8))}px`,
    transform: `translate(-50%, ${showAbove ? "-100%" : "0"})`,
  }

  return (
    <div className="story-tooltip" role="tooltip" style={style}>
      {text}
    </div>
  )
}
