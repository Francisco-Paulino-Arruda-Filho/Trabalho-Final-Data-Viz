import { AGENT_COLORS, HIGHLIGHT_COLOR, NAVY_BG } from "@/lib/colors"

export interface RobotAvatarProps {
  agent?: string
  color?: string
  width?: number
  height?: number
  bob?: boolean
  animationDelay?: string
  glow?: boolean
  className?: string
}

/**
 * Reusable factory robot SVG colored in an agent's brand color.
 */
export function RobotAvatar({
  agent,
  color,
  width = 80,
  height = 120,
  bob = false,
  animationDelay,
  glow = false,
  className,
}: RobotAvatarProps) {
  const fill = color ?? (agent ? AGENT_COLORS[agent] : "#C9D1E2") ?? "#C9D1E2"

  return (
    <span
      className={className}
      style={{
        position: "relative",
        display: "inline-block",
        width,
        height,
        lineHeight: 0,
      }}
    >
      {glow && (
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            left: -6,
            right: -6,
            bottom: -4,
            height: 12,
            borderRadius: "50%",
            background: HIGHLIGHT_COLOR,
          }}
        />
      )}
      <svg
        className={bob ? "factory-bob" : undefined}
        style={{ animationDelay, position: "relative" }}
        viewBox="-50 -150 100 150"
        width={width}
        height={height}
        aria-hidden="true"
      >
        <rect x="-2" y="-146" width="4" height="20" fill="#8D99B5" />
        <circle cx="0" cy="-148" r="6" fill="#AEB8CE" />
        <rect x="-44" y="-70" width="13" height="46" rx="6.5" fill={fill} />
        <rect x="31" y="-70" width="13" height="46" rx="6.5" fill={fill} />
        <rect x="-28" y="-124" width="56" height="46" rx="15" fill={fill} />
        <rect x="-20" y="-116" width="40" height="29" rx="10" fill={NAVY_BG} />
        <rect x="-12" y="-108" width="8" height="13" rx="4" fill="#E8ECF4" />
        <rect x="4" y="-108" width="8" height="13" rx="4" fill="#E8ECF4" />
        <rect x="-31" y="-72" width="62" height="72" rx="17" fill={fill} />
        <rect x="-16" y="-56" width="32" height="26" rx="8" fill={NAVY_BG} opacity="0.25" />
      </svg>
    </span>
  )
}

export interface HumanWorkerAvatarProps {
  width?: number
  height?: number
  bob?: boolean
  variant?: "worker" | "inspector"
}

/**
 * Reusable human factory worker / inspector SVG.
 */
export function HumanWorkerAvatar({
  width = 80,
  height = 112,
  bob = false,
  variant = "worker",
}: HumanWorkerAvatarProps) {
  if (variant === "inspector") {
    return (
      <svg
        className={bob ? "factory-bob" : undefined}
        viewBox="-50 -140 100 140"
        width={width}
        height={height}
        aria-hidden="true"
      >
        <rect x="-27" y="-92" width="54" height="92" rx="18" fill="#E8ECF4" />
        <rect x="-44" y="-84" width="15" height="56" rx="7" fill="#AEB8CE" />
        <rect x="29" y="-84" width="15" height="56" rx="7" fill="#AEB8CE" />
        <circle cx="0" cy="-114" r="19" fill="#C9A57B" />
        <path d="M-21,-118a21,21 0 0 1 42,0z" fill="#58678A" />
      </svg>
    )
  }

  return (
    <svg
      className={bob ? "factory-bob" : undefined}
      viewBox="-50 -140 100 140"
      width={width}
      height={height}
      aria-hidden="true"
    >
      <rect x="-27" y="-92" width="54" height="92" rx="18" fill="#C9A57B" />
      <rect x="-27" y="-52" width="54" height="9" fill="#58678A" />
      <rect x="-44" y="-84" width="15" height="56" rx="7" fill="#A9845A" />
      <rect x="29" y="-84" width="15" height="56" rx="7" fill="#A9845A" />
      <circle cx="-37" cy="-24" r="8" fill="#E8C4A8" />
      <circle cx="37" cy="-24" r="8" fill="#E8C4A8" />
      <circle cx="0" cy="-114" r="19" fill="#E8C4A8" />
      <path d="M-21,-118a21,21 0 0 1 42,0z" fill="#AEB8CE" />
      <rect x="-26" y="-120" width="52" height="7" rx="3.5" fill="#8D99B5" />
    </svg>
  )
}
