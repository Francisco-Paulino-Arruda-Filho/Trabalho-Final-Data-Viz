import { describe, expect, it } from "bun:test"
import { SCENES, STEPS } from "@/data/storyScript"
import {
  INITIAL_STORY_STATE,
  applyDisabledChips,
  computeStepDurationSec,
  getFilterChips,
  resolveEffectiveScale,
  storyReducer,
} from "@/context/StoryContext"

describe("storyReducer", () => {
  it("starts at step 0 with autoplay off and no overrides", () => {
    expect(INITIAL_STORY_STATE).toEqual({
      step: 0,
      isPlaying: false,
      override: null,
      disabledChips: null,
      scaleMode: null,
    })
  })

  it("advances and clamps steps while clearing overrides, disabled chips, and custom scale", () => {
    const modified = {
      step: 3,
      isPlaying: true,
      override: { sceneIndex: 0, kind: "agent", value: "Codex" },
      disabledChips: { sceneIndex: 0, keys: ["agent" as const] },
      scaleMode: { sceneIndex: 0, value: "total" as const },
    }
    const next = storyReducer(modified, { type: "GO_TO_STEP", step: 4 })
    expect(next.step).toBe(4)
    expect(next.override).toBeNull()
    expect(next.disabledChips).toBeNull()
    expect(next.scaleMode).toBeNull()
    expect(next.isPlaying).toBe(true)

    const clampedLow = storyReducer(next, { type: "GO_TO_STEP", step: -5 })
    expect(clampedLow.step).toBe(0)
    const clampedHigh = storyReducer(next, { type: "GO_TO_STEP", step: 999 })
    expect(clampedHigh.step).toBe(STEPS.length - 1)
  })

  it("SYNC_SCROLL_STEP pauses autoplay and resets overrides when step changes", () => {
    const state = {
      ...INITIAL_STORY_STATE,
      step: 2,
      isPlaying: true,
      scaleMode: { sceneIndex: 0, value: "share" as const },
    }
    const synced = storyReducer(state, { type: "SYNC_SCROLL_STEP", step: 3 })
    expect(synced.step).toBe(3)
    expect(synced.isPlaying).toBe(false)
    expect(synced.scaleMode).toBeNull()
  })

  it("TOGGLE_PLAYING from cover (step 0) starts playing and jumps to step 1", () => {
    const started = storyReducer(INITIAL_STORY_STATE, { type: "TOGGLE_PLAYING" })
    expect(started.isPlaying).toBe(true)
    expect(started.step).toBe(1)

    const paused = storyReducer(started, { type: "TOGGLE_PLAYING" })
    expect(paused.isPlaying).toBe(false)
    expect(paused.step).toBe(1)
  })

  it("toggling a filter chip pauses autoplay and toggles the key", () => {
    const playing = { ...INITIAL_STORY_STATE, step: 2, isPlaying: true }
    const off = storyReducer(playing, { type: "TOGGLE_CHIP", sceneIndex: 0, key: "agent" })
    expect(off.isPlaying).toBe(false)
    expect(off.disabledChips).toEqual({ sceneIndex: 0, keys: ["agent"] })

    const on = storyReducer(off, { type: "TOGGLE_CHIP", sceneIndex: 0, key: "agent" })
    expect(on.disabledChips).toEqual({ sceneIndex: 0, keys: [] })
  })

  it("DISABLE_ALL_CHIPS disables provided keys and clears override; RESTORE_FILTERS resets all", () => {
    const state = {
      ...INITIAL_STORY_STATE,
      step: 2,
      isPlaying: true,
      override: { sceneIndex: 0, kind: "month", value: "2025-06" },
    }
    const disabled = storyReducer(state, {
      type: "DISABLE_ALL_CHIPS",
      sceneIndex: 0,
      keys: ["agent", "period"],
    })
    expect(disabled.isPlaying).toBe(false)
    expect(disabled.override).toBeNull()
    expect(disabled.disabledChips).toEqual({ sceneIndex: 0, keys: ["agent", "period"] })

    const scaled = storyReducer(disabled, {
      type: "SET_SCALE",
      sceneIndex: 0,
      value: "total",
    })
    expect(scaled.scaleMode).toEqual({ sceneIndex: 0, value: "total" })

    const restored = storyReducer(scaled, { type: "RESTORE_FILTERS" })
    expect(restored.disabledChips).toBeNull()
    expect(restored.scaleMode).toBeNull()
    expect(restored.override).toBeNull()
  })
})

describe("autoplay duration formula", () => {
  it("uses explicit durationSec when provided on the insight", () => {
    // Scene 0 (explosao), insight 3 has dur: 6; insight 4 has dur: 3
    const stepIdx3 = STEPS.findIndex((s) => s.sceneIndex === 0 && s.insightIndex === 3)
    const stepIdx4 = STEPS.findIndex((s) => s.sceneIndex === 0 && s.insightIndex === 4)
    expect(computeStepDurationSec(stepIdx3)).toBe(6)
    expect(computeStepDurationSec(stepIdx4)).toBe(3)
  })

  it("scales base duration by message length (5/7 for <70 chars, 9/7 for >100 chars)", () => {
    // Cover has empty message (<70 chars) -> round(7 * 5/7) = 5
    expect(computeStepDurationSec(0)).toBe(5)
    // Scene 0 insight 0 has message length > 100 -> round(7 * 9/7) = 9
    expect(computeStepDurationSec(1)).toBe(9)
    // Find a mid-length insight (70..100 chars, no explicit durationSec) -> 7s
    const stepMid = STEPS.findIndex((s) => {
      if (s.sceneIndex < 0) return false
      const ins = SCENES[s.sceneIndex].insights[s.insightIndex]
      return !ins.durationSec && ins.message.length >= 70 && ins.message.length <= 100
    })
    expect(stepMid).toBeGreaterThan(0)
    expect(computeStepDurationSec(stepMid)).toBe(7)
  })
})

describe("filter chips and scale resolution", () => {
  it("builds toggleable chips and strips dependent flags when agent chip is disabled", () => {
    const scene0 = SCENES[0]
    const ins1 = scene0.insights[1] // Devin + period 2024-12..2025-04 + fatia
    const chips = getFilterChips(scene0.chartKind, ins1)
    expect(chips.map((c) => c.key)).toEqual(["agent", "period"])

    const stripped = applyDisabledChips(scene0.chartKind, ins1, ["agent"])
    expect(stripped.filters.agents).toEqual([])
    expect(stripped.showSliceGhost).toBe(false)
    expect(stripped.filters.period).toEqual(["2024-12", "2025-04"])
  })

  it("hides Q2 default series chip on pista scene and restores Q2 when series chip is disabled", () => {
    const pista = SCENES[1]
    expect(getFilterChips(pista.chartKind, pista.insights[0])).toEqual([])
    expect(getFilterChips(pista.chartKind, pista.insights[1]).map((c) => c.key)).toEqual(["series"])

    const stripped = applyDisabledChips(pista.chartKind, pista.insights[1], ["series"])
    expect(stripped.filters.series).toBe("Q2")
    expect(stripped.filters.agents).toEqual(["Claude Code"])
  })

  it("resolves scale mode defaults and honest warnings", () => {
    const muro = SCENES.find((s) => s.id === "muro")!
    const muroDefault = resolveEffectiveScale("muro", muro.insights[0], null)
    expect(muroDefault.scaleMode).toBe("from30")
    expect(muroDefault.warning).toContain("30%")

    const tempo = SCENES.find((s) => s.id === "tempo")!
    const tempoDefault = resolveEffectiveScale("tempo", tempo.insights[0], null)
    expect(tempoDefault.scaleMode).toBe("log")
    expect(tempoDefault.warning).toBe("")

    const tempoLinear = resolveEffectiveScale("tempo", tempo.insights[0], "linear")
    expect(tempoLinear.scaleMode).toBe("linear")
    expect(tempoLinear.warning).toContain("linear")

    const desfecho = SCENES.find((s) => s.id === "desfecho")!
    const desfechoScale = resolveEffectiveScale("desfecho", desfecho.insights[0], null)
    expect(desfechoScale.warning).toContain("0–100%")
  })
})
