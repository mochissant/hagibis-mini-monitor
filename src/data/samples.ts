import type { Input } from "./schema"

/**
 * サンプルデータ（docs/design-doc.md §8.2）。
 * いつ開いても同じ場面になるよう、時刻は「基準時刻」からの相対で作る。
 * 基準時刻は ?now= があればそれ、無ければ開いた時刻。
 * どれも source: "sample" なので、画面には「試作・サンプル」が出る。
 */
export const scenarioNames = [
  "normal",
  "departure",
  "after-departure",
  "no-events",
  "no-weather",
  "tanu-unknown",
  "tanu-working",
  "tanu-confirm",
  "tanu-message",
  "tanu-message-expired",
] as const

export type ScenarioName = (typeof scenarioNames)[number]

export function isScenarioName(v: string | null): v is ScenarioName {
  return v !== null && (scenarioNames as readonly string[]).includes(v)
}

const at = (base: Date, minutes: number) => new Date(base.getTime() + minutes * 60_000).toISOString()

export function buildSample(name: ScenarioName, base: Date): unknown {
  const empty: Input = { source: "sample", departures: [], events: [], weather: null, tanu: null }
  const weather = {
    fetchedAt: at(base, -30),
    validFrom: at(base, -60),
    validTo: at(base, 300),
    temperatureC: 13,
    precipitationProbability: 50,
  }
  switch (name) {
    case "normal":
      return { ...empty, events: [{ startsAt: at(base, 25) }] }
    case "departure":
      return {
        ...empty,
        departures: [{ departAt: at(base, 25) }],
        weather,
        tanu: { state: "working", updatedAt: at(base, -1) },
      }
    case "after-departure":
      return { ...empty, departures: [{ departAt: at(base, -5) }], weather }
    case "no-events":
      return empty
    case "no-weather":
      return { ...empty, departures: [{ departAt: at(base, 25) }] }
    case "tanu-unknown":
      // 状態が古い（60分前）→ 連携なしとして扱う
      return { ...empty, tanu: { state: "working", updatedAt: at(base, -60) } }
    case "tanu-working":
      return { ...empty, tanu: { state: "working", updatedAt: at(base, -1) } }
    case "tanu-confirm":
      return { ...empty, tanu: { state: "needs-confirmation", updatedAt: at(base, -1) } }
    case "tanu-message":
      return {
        ...empty,
        tanu: {
          state: "idle",
          updatedAt: at(base, -1),
          message: { text: "そろそろお茶にしよう", expiresAt: at(base, 60) },
        },
      }
    case "tanu-message-expired":
      return {
        ...empty,
        tanu: {
          state: "idle",
          updatedAt: at(base, -1),
          message: { text: "そろそろお茶にしよう", expiresAt: at(base, -1) },
        },
      }
  }
}
