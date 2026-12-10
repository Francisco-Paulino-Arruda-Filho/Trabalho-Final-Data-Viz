import { useMemo, type CSSProperties, type ComponentType } from "react"
import { useFilters } from "@/context/FilterContext"
import type { AggregatedData, RawDatasets } from "@/data/aggregations"
import { HIGHLIGHT_COLOR, NAVY_BG } from "@/lib/colors"
import DrawerP1Teams from "./questions/DrawerP1Teams"
import DrawerP5Friction from "./questions/DrawerP5Friction"
import DrawerP6Concentration from "./questions/DrawerP6Concentration"
import DrawerP12Tests from "./questions/DrawerP12Tests"
import DrawerP13AiReviewer from "./questions/DrawerP13AiReviewer"
import DrawerP14Issues from "./questions/DrawerP14Issues"
import DrawerP15StarsWall from "./questions/DrawerP15StarsWall"
import DrawerP16Languages from "./questions/DrawerP16Languages"
import DrawerP17InlineComments from "./questions/DrawerP17InlineComments"
import { QuestionCardShell } from "./questions/QuestionCardShell"
import { DRAWER_TABS, getIgnoredFiltersMessage } from "./questions/questionCardHelpers"

interface Props {
  data: AggregatedData
  raw?: RawDatasets
  /** Optional controlled override for testing or preselecting a closed/specific state. */
  initialTab?: string | null
}

const TAB_COMPONENTS: Record<string, ComponentType<{ data: AggregatedData }>> = {
  P1: DrawerP1Teams,
  P5: DrawerP5Friction,
  P6: DrawerP6Concentration,
  P12: DrawerP12Tests,
  P13: DrawerP13AiReviewer,
  P14: DrawerP14Issues,
  P15: DrawerP15StarsWall,
  P16: DrawerP16Languages,
  P17: DrawerP17InlineComments,
}

const sectionStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 12,
  marginTop: 24,
}

const kickerStyle: CSSProperties = {
  fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
  fontSize: 16,
  fontWeight: 600,
  letterSpacing: "0.04em",
  color: "#36425F",
}

const tabBarStyle: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: 8,
}

const panelWrapStyle: CSSProperties = {
  maxWidth: 1040,
}

export default function MoreQuestionsDrawer({ data, initialTab }: Props) {
  const { drawerTab, setDrawerTab, focusFilters } = useFilters()
  const activeTabId = initialTab !== undefined ? initialTab : drawerTab

  const activeMeta = useMemo(
    () => DRAWER_TABS.find((t) => t.id === activeTabId) ?? null,
    [activeTabId],
  )

  const ignoredMessage = useMemo(
    () => (activeMeta ? getIgnoredFiltersMessage(focusFilters, activeMeta.reactsTo) : ""),
    [activeMeta, focusFilters],
  )

  const ActiveComponent = activeMeta ? TAB_COMPONENTS[activeMeta.id] : null

  return (
    <section
      style={sectionStyle}
      aria-label="Mais perguntas (P1–P17)"
      data-testid="more-questions-drawer"
    >
      <div style={kickerStyle}>
        MAIS PERGUNTAS (P1–P17) · UM CARTÃO POR VEZ · OS FILTROS DE AGENTE VALEM AQUI TAMBÉM
      </div>

      <div role="group" aria-label="Abas de perguntas detalhadas" style={tabBarStyle}>
        {DRAWER_TABS.map((tab) => {
          const isActive = activeTabId === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => setDrawerTab(isActive ? null : tab.id)}
              style={{
                minHeight: 44,
                padding: "0 14px",
                border: 0,
                borderRadius: 999,
                fontSize: 16,
                fontWeight: 600,
                cursor: "pointer",
                background: isActive ? HIGHLIGHT_COLOR : "transparent",
                color: NAVY_BG,
                boxShadow: isActive ? "none" : `inset 0 0 0 2px ${NAVY_BG}`,
              }}
            >
              {tab.buttonLabel}
            </button>
          )
        })}
      </div>

      {activeMeta && ActiveComponent ? (
        <div style={panelWrapStyle} data-drawer-tab={activeMeta.id}>
          <QuestionCardShell
            numberLabel={activeMeta.numberLabel}
            title={activeMeta.title}
            question={activeMeta.question}
            sliceLabel={activeMeta.sliceLabel}
            reactsToLabels={activeMeta.reactsToLabels}
            ignoredMessage={ignoredMessage}
            note={activeMeta.note}
            testId={`drawer-panel-${activeMeta.id}`}
          >
            <ActiveComponent data={data} />
          </QuestionCardShell>
        </div>
      ) : null}
    </section>
  )
}
