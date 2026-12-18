import { describe, expect, it } from "bun:test"
import {
  GROUP_TITLE_Y,
  REPO_LABEL_MAX_CHARS,
  networkHeaderLayout,
  truncateRepoLabel,
} from "@/components/charts/NetworkChart"

describe("NetworkChart (V-12)", () => {
  it("CHRT-015: trunca nomes longos de repositório com reticências", () => {
    const long = "organizacao-muito-longa/repositorio-com-nome-enorme"
    const out = truncateRepoLabel(long)
    expect(out.length).toBeLessThanOrEqual(REPO_LABEL_MAX_CHARS)
    expect(out.endsWith("…")).toBe(true)
    expect(truncateRepoLabel("oven-sh/bun")).toBe("oven-sh/bun")
  })

  it("CHRT-015: rótulo rotacionado mais longo não alcança o título de grupo", () => {
    const layout = networkHeaderLayout()
    expect(layout.labelTop).toBeGreaterThan(GROUP_TITLE_Y + 8)
  })

  it("CHRT-015: reserva margem à direita para o rótulo rotacionado da última coluna", () => {
    const layout = networkHeaderLayout()
    expect(layout.rightOverflow).toBeGreaterThan(0)
  })
})
