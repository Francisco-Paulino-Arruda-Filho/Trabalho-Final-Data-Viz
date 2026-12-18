import { useEffect, useState, type MouseEvent } from "react"
import { useFilters } from "@/context/FilterContext"
import { BI_NAV_GROUPS, type BiNavigationItem } from "./biNavigation.ts"

export default function BiNavigation() {
  const { setDrawerTab } = useFilters()
  const [pending, setPending] = useState<BiNavigationItem | null>(null)
  const [expanded, setExpanded] = useState(
    () => typeof window === "undefined" || window.innerWidth > 1100,
  )
  const [active, setActive] = useState("")

  useEffect(() => {
    if (!pending) return
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(pending.id)
      if (!target) return
      const header = document.querySelector<HTMLElement>(".story-header")
      const filters = document.querySelector<HTMLElement>(
        '[aria-label="Barra de filtros do painel coordenado"]',
      )
      const offset =
        (header?.getBoundingClientRect().height ?? 0) +
        (filters?.getBoundingClientRect().height ?? 0) +
        16
      const top = Math.max(0, window.scrollY + target.getBoundingClientRect().top - offset)
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      target.focus({ preventScroll: true })
      window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" })
      setActive(pending.id)
      setPending(null)
    })
    return () => cancelAnimationFrame(frame)
  }, [pending])

  useEffect(() => {
    const update = () => {
      const header = document.querySelector<HTMLElement>(".story-header")
      const filters = document.querySelector<HTMLElement>(
        '[aria-label="Barra de filtros do painel coordenado"]',
      )
      const line =
        (header?.getBoundingClientRect().height ?? 0) +
        (filters?.getBoundingClientRect().height ?? 0) +
        40
      const candidates = BI_NAV_GROUPS.flatMap((group) => group.items)
        .map((item) => ({
          id: item.id,
          rect: document.getElementById(item.id)?.getBoundingClientRect(),
        }))
        .filter((item) => item.rect && item.rect.top <= line && item.rect.bottom > line)
      if (candidates.length) setActive(candidates[0].id)
    }
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [])

  function navigate(event: MouseEvent<HTMLAnchorElement>, item: BiNavigationItem) {
    event.preventDefault()
    if (item.tab) setDrawerTab(item.tab)
    if (window.innerWidth <= 1100) setExpanded(false)
    setPending(item)
  }

  return (
    <nav aria-label="Navegação das análises" className="bi-navigation">
      <details
        className="bi-navigation-details"
        open={expanded}
        onToggle={(event) => setExpanded(event.currentTarget.open)}
      >
        <summary>Explorar análises</summary>
        <div className="bi-navigation-list">
          {BI_NAV_GROUPS.map((group) => (
            <div key={group.label} className="bi-navigation-group">
              <span>{group.label}</span>
              {group.items.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={active === item.id ? "location" : undefined}
                  onClick={(event) => navigate(event, item)}
                >
                  {item.label}
                </a>
              ))}
            </div>
          ))}
        </div>
      </details>
    </nav>
  )
}
