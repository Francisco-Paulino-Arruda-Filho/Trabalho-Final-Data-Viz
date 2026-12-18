import { describe, expect, it } from "bun:test"
import { MONTHLY_MONTH_LABEL_EXPR } from "@/components/charts/MonthlyChart"

describe("MonthlyChart month labels", () => {
  it("usa o mesmo formato de mês do resto do app (dez/24, não 'dez 24')", () => {
    expect(MONTHLY_MONTH_LABEL_EXPR).toContain("+ '/' +")
    expect(MONTHLY_MONTH_LABEL_EXPR).not.toContain("+ ' ' +")
  })
})
