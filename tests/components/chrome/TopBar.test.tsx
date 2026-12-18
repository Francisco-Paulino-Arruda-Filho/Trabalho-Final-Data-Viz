import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "bun:test"
import { SCENES, STEPS } from "@/data/storyScript"
import { StoryProvider } from "@/context/StoryContext"
import { TopBar, buildStationPills, formatStatusCounter } from "@/components/chrome/TopBar"

describe("TopBar station pills and status counter", () => {
  it("renders only the station number when inactive and expands number + station name when active", () => {
    const pillsAtScene0 = buildStationPills(0)
    expect(pillsAtScene0).toHaveLength(11)
    expect(pillsAtScene0[0]).toMatchObject({
      numberLabel: "1",
      stationLabel: "Explosão",
      isActive: true,
      title: "Explosão · Ato 2 · Adoção",
      ariaLabel: "Cena 1: A explosão (Ato 2 · Adoção)",
    })
    expect(pillsAtScene0[1]).toMatchObject({
      numberLabel: "2",
      stationLabel: "",
      isActive: false,
      title: "Pista externa · Ato 1 · Metodologia",
      ariaLabel: "Cena 2: A pista externa (Ato 1 · Metodologia)",
    })
    expect(pillsAtScene0[10]).toMatchObject({
      numberLabel: "11",
      stationLabel: "",
      isActive: false,
    })
  })

  it("formats status counter for cover, guided scenes, and free exploration scene 11", () => {
    expect(formatStatusCounter(0)).toBe("capa · role para baixo ou ←/→")
    expect(formatStatusCounter(1)).toBe("cena 1/11 · insight 0/6")
    const biStep = STEPS.length - 1
    expect(formatStatusCounter(biStep)).toBe("cena 11/11 · painel livre")
  })

  it("renders fixed 166px header with Portuguese brand title, controls, and FactoryPanel", () => {
    const html = renderToStaticMarkup(
      <StoryProvider>
        <TopBar data={null} />
      </StoryProvider>,
    )
    expect(html).toContain("A fábrica de PRs")
    expect(html).toContain("capa · role para baixo ou ←/→")
    expect(html).toContain('aria-label="Insight anterior"')
    expect(html).toContain('aria-label="Próximo insight"')
    expect(html).toContain('aria-pressed="false"')
    expect(html).toContain("Auto ▶")
    for (let i = 0; i < SCENES.length; i++) {
      expect(html).toContain(`Cena ${i + 1}: ${SCENES[i].title} (${SCENES[i].act})`)
    }
  })
})
