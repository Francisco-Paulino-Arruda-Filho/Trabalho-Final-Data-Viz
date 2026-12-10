import type { MonthlyRow } from "@/lib/types"

export interface PreparedMonthlyRow extends MonthlyRow {
  date: string
  share: number
  partial: boolean
}

export interface MonthlyCoverageBounds {
  dateMin?: string
  dateMax?: string
}

function isFirstMonthPartial(dateMin?: string): boolean {
  if (!dateMin) return true
  return dateMin.slice(8, 10) !== "01"
}

function isLastMonthPartial(dateMax?: string): boolean {
  if (!dateMax) return true
  const year = Number(dateMax.slice(0, 4))
  const month = Number(dateMax.slice(5, 7))
  const day = Number(dateMax.slice(8, 10))
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return day < lastDay
}

export function prepareMonthlyRows(
  data: MonthlyRow[],
  bounds?: MonthlyCoverageBounds,
): {
  rows: PreparedMonthlyRow[]
  ticks: number[]
} {
  const months = [...new Set(data.map((row) => row.month))].sort()
  const first = months[0]
  const last = months[months.length - 1]
  const firstPartial = bounds ? isFirstMonthPartial(bounds.dateMin) : true
  const lastPartial = bounds ? isLastMonthPartial(bounds.dateMax) : true
  const totals = new Map<string, number>()

  data.forEach((row) => {
    totals.set(row.month, (totals.get(row.month) ?? 0) + row.prs)
  })

  return {
    rows: data.map((row) => ({
      ...row,
      date: `${row.month}-01`,
      share: row.prs / (totals.get(row.month) || 1),
      partial: (row.month === first && firstPartial) || (row.month === last && lastPartial),
    })),
    ticks: months.map((month) =>
      Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1),
    ),
  }
}
