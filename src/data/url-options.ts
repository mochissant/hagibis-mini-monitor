import { isScenarioName, type ScenarioName } from "./samples"

/** URL のクエリで受け取る開発・確認用の指定（docs/design-doc.md §4.4）。画面に操作部品は置かない。 */
export type UrlOptions = {
  scenario: ScenarioName
  /** 疑似の現在時刻。指定時はそこから時計が進む */
  now: Date | null
  theme: "day" | "night" | null
  timeZone: string | null
  wakeLock: boolean
  /** たぬの受け口（§12）。http(s) のみ */
  tanuUrl: string | null
  /** ミニモニター用のウインドウとして開かれた（Hammerspoon が付ける）。ウインドウ名を変えて見分けられるようにする */
  miniDisplay: boolean
}

export function readUrlOptions(search: string): UrlOptions {
  const p = new URLSearchParams(search)
  const scenario = p.get("scenario")
  const nowRaw = p.get("now")
  const now = nowRaw ? new Date(nowRaw) : null
  const theme = p.get("theme")
  const tz = p.get("tz")
  return {
    scenario: isScenarioName(scenario) ? scenario : "normal",
    now: now && !Number.isNaN(now.getTime()) ? now : null,
    theme: theme === "night" || theme === "day" ? theme : null,
    timeZone: tz && isValidTimeZone(tz) ? tz : null,
    wakeLock: p.get("wakelock") !== "off",
    tanuUrl: readHttpUrl(p.get("tanu")),
    miniDisplay: p.get("display") === "mini",
  }
}

function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("ja-JP", { timeZone: tz })
    return true
  } catch {
    return false
  }
}

function readHttpUrl(v: string | null): string | null {
  if (!v) return null
  try {
    const u = new URL(v)
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null
  } catch {
    return null
  }
}
