import { describe, expect, it } from "bun:test"
import {
  PT_BR_MONTH_LABEL_EXPR,
  PT_BR_NUMBER_LOCALE,
  PT_BR_TIME_LOCALE,
  PT_BR_VEGA_LOCALE,
  formatNumberPtBr,
  formatTimePtBr,
} from "@/lib/locale"

describe("V-15: pt-BR number locale (single configuration point)", () => {
  it("uses comma as decimal and dot as thousands separator", () => {
    expect(PT_BR_NUMBER_LOCALE.decimal).toBe(",")
    expect(PT_BR_NUMBER_LOCALE.thousands).toBe(".")
  })

  it("formats integers and decimals like the narrative (14.000 / 0,5)", () => {
    expect(formatNumberPtBr(",", 14000)).toBe("14.000")
    expect(formatNumberPtBr(",", 13572)).toBe("13.572")
    expect(formatNumberPtBr(".1f", 0.5)).toBe("0,5")
    expect(formatNumberPtBr(".3f", 0.001)).toBe("0,001")
    expect(formatNumberPtBr(".1%", 0.725)).toBe("72,5%")
  })

  it("Vega locale bundles the same number and time definitions", () => {
    expect(PT_BR_VEGA_LOCALE.number).toBe(PT_BR_NUMBER_LOCALE)
    expect(PT_BR_VEGA_LOCALE.time).toBe(PT_BR_TIME_LOCALE)
  })
})

describe("V-06: pt-BR month labels", () => {
  it("short months are lowercase Portuguese abbreviations", () => {
    expect(PT_BR_TIME_LOCALE.shortMonths).toEqual([
      "jan",
      "fev",
      "mar",
      "abr",
      "mai",
      "jun",
      "jul",
      "ago",
      "set",
      "out",
      "nov",
      "dez",
    ])
  })

  it("formats dates as fev/25", () => {
    expect(formatTimePtBr("%b/%y", new Date(2025, 1, 15))).toBe("fev/25")
  })

  it("month label expression turns 'YYYY-MM' strings into 'mmm/aa'", () => {
    expect(PT_BR_MONTH_LABEL_EXPR).toContain("datum.value")
    expect(PT_BR_MONTH_LABEL_EXPR).toContain("'fev'")
  })
})
