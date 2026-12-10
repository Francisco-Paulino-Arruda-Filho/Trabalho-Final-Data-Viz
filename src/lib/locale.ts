import { formatLocale, timeFormatLocale } from "d3"
import type { FormatLocaleDefinition, TimeLocaleDefinition } from "d3"

/**
 * Single source of the pt-BR locale for every chart (V-15).
 *
 * - Vega-Lite: `VegaChart` injects `PT_BR_VEGA_LOCALE` as `config.locale`, so axes, legends,
 *   text marks and tooltips with a `format` (",", ".1f", "%", "~s"...) render 14.000 / 0,5.
 * - D3 / React: use `ptBrNumber`, `ptBrTime` or the helpers below instead of `toFixed`/en-US.
 */
export const PT_BR_NUMBER_LOCALE: FormatLocaleDefinition = {
  decimal: ",",
  thousands: ".",
  grouping: [3],
  currency: ["R$ ", ""],
}

export const PT_BR_TIME_LOCALE: TimeLocaleDefinition = {
  dateTime: "%A, %e de %B de %Y. %X",
  date: "%d/%m/%Y",
  time: "%H:%M:%S",
  periods: ["AM", "PM"],
  days: ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"],
  shortDays: ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"],
  months: [
    "janeiro",
    "fevereiro",
    "março",
    "abril",
    "maio",
    "junho",
    "julho",
    "agosto",
    "setembro",
    "outubro",
    "novembro",
    "dezembro",
  ],
  shortMonths: ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
}

/** Locale object accepted by Vega/Vega-Lite `config.locale`. */
export const PT_BR_VEGA_LOCALE = {
  number: PT_BR_NUMBER_LOCALE,
  time: PT_BR_TIME_LOCALE,
}

export const ptBrNumber = formatLocale(PT_BR_NUMBER_LOCALE)
export const ptBrTime = timeFormatLocale(PT_BR_TIME_LOCALE)

/** Formats a number with a d3-format specifier using pt-BR separators. */
export function formatNumberPtBr(specifier: string, value: number): string {
  return ptBrNumber.format(specifier)(value)
}

/** Formats a date with a d3-time-format specifier using pt-BR month/day names. */
export function formatTimePtBr(specifier: string, date: Date): string {
  return ptBrTime.format(specifier)(date)
}

/**
 * Vega expression for axis `labelExpr` on ordinal "YYYY-MM" month strings: "2025-02" → "fev/25",
 * the same month format used by the narrative (`formatMonthLabel`).
 */
export const PT_BR_MONTH_LABEL_EXPR =
  "[" +
  PT_BR_TIME_LOCALE.shortMonths.map((m) => `'${m}'`).join(",") +
  "][toNumber(slice(datum.value, 5, 7)) - 1] + '/' + slice(datum.value, 2, 4)"
