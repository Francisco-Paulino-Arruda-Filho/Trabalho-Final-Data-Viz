import { describe, expect, it } from "bun:test"
import {
  buildP10BotAuditSpec,
  buildP10FollowersSpec,
} from "@/components/bi/questions/questionCardHelpers"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySpec = any

describe("QuestionP10P11Card (V-17, layout nos builders do questionCardHelpers)", () => {
  const followers: AnySpec = buildP10FollowersSpec([])
  const bots: AnySpec = buildP10BotAuditSpec([])

  it("CHRT-015: rótulo do dumbbell fica à direita do ponto mais à direita", () => {
    const text = followers.layer.find((l: AnySpec) => l.mark.type === "text")
    expect(text.transform[0].calculate).toBe("max(datum.mergeZero, datum.merge100Plus)")
    expect(text.encoding.x.field).toBe(text.transform[0].as)
  })

  it("CHRT-015: título de eixo curto e padding à direita para rótulos", () => {
    const rule = followers.layer.find((l: AnySpec) => l.mark.type === "rule")
    expect(rule.encoding.x.title.length).toBeLessThanOrEqual(40)
    expect(followers.padding.right).toBeGreaterThanOrEqual(40)
    expect(bots.padding.right).toBeGreaterThanOrEqual(40)
  })
})
