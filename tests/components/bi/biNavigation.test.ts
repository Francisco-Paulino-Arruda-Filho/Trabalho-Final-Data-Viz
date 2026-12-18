import { describe, expect, it } from "bun:test"
import { BI_NAV_GROUPS, findBiNavigationItem } from "@/components/bi/biNavigation.ts"

describe("Navegação do painel", () => {
  it("STORY-026: dá acesso a todos os gráficos e às análises detalhadas sem destinos duplicados", () => {
    const items = BI_NAV_GROUPS.flatMap((group) => group.items)
    expect(items.filter((item) => item.tab).map((item) => item.tab)).toEqual([
      "P1",
      "P5",
      "P6",
      "P12",
      "P13",
      "P14",
      "P15",
      "P16",
      "P17",
    ])
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length)
    expect(findBiNavigationItem("bi-card-calendar")?.label).toBe("Calendário diário")
    expect(findBiNavigationItem("drawer-panel-P5")?.tab).toBe("P5")
    expect(findBiNavigationItem("inexistente")).toBeUndefined()
    expect(items.every((item) => !/^P\d|^A\d/.test(item.label))).toBe(true)
  })
})
