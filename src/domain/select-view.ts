import type { Input } from "@/data/schema"
import type { Config } from "./config"
import { formatHM, MINUTE, minutesUntil } from "./time"

/**
 * 画面の判定（docs/design-doc.md §6.1）。React に依存しない純粋な関数。
 * 画面はこの結果を表示するだけにする。
 */

/** sleeping = 連携なし・更新が途切れた（寝姿）。idle = 連携ありで待機中 */
export type TanuPose = "sleeping" | "idle" | "working" | "needs-confirmation"

export type TanuView = {
  pose: TanuPose
  /** 姿勢だけに頼らない短いラベル。連携なし・待機中は無し */
  label: "調べもの中" | "確認待ち" | null
}

export type NormalView = {
  kind: "normal"
  time: string
  /** 「次の予定まで あと25分」。無ければ null */
  supporting: string | null
  /** 夜モードでは null（時計だけ） */
  tanu: TanuView | null
  /** たぬの一言（AI が書いた文）。事実の列とは別に出す */
  tanuMessage: string | null
}

export type DepartureView = {
  kind: "departure"
  currentTime: string
  departTime: string
  remaining: string
  /** 「13°C・降水確率50%」。有効な天気が無ければ null */
  weather: string | null
  tanu: TanuView | null
}

export type View = (NormalView | DepartureView) & { isSample: boolean }

export type SelectOptions = { night: boolean }

export function selectView(now: Date, input: Input, config: Config, options: SelectOptions): View {
  const isSample = input.source === "sample"
  const tz = config.timeZone
  const t = now.getTime()

  const tanuView = selectTanu(now, input, config)

  // 出発前: departAt - lead <= now < departAt の最も早いもの。予定から推測はしない。
  const departure = input.departures
    .map((d) => new Date(d.departAt))
    .filter((at) => at.getTime() - config.departureLeadMinutes * MINUTE <= t && t < at.getTime())
    .sort((a, b) => a.getTime() - b.getTime())[0]

  if (departure) {
    return {
      kind: "departure",
      isSample,
      currentTime: formatHM(now, tz),
      departTime: formatHM(departure, tz),
      remaining: `あと${minutesUntil(departure, now)}分`,
      weather: selectWeather(now, departure, input, config),
      tanu: options.night ? null : tanuView,
    }
  }

  const nextEvent = input.events
    .map((e) => new Date(e.startsAt))
    .filter((at) => at.getTime() > t && at.getTime() - t <= config.eventSoonMinutes * MINUTE)
    .sort((a, b) => a.getTime() - b.getTime())[0]

  if (options.night) {
    return { kind: "normal", isSample, time: formatHM(now, tz), supporting: null, tanu: null, tanuMessage: null }
  }

  const supporting = nextEvent ? `次の予定まで あと${minutesUntil(nextEvent, now)}分` : null

  // 一言は補足が無いときだけ（補足は1行まで）。連携あり・期限内のときだけ。
  const message = input.tanu?.message
  const tanuMessage =
    supporting === null && message && isLinked(now, input, config) && new Date(message.expiresAt).getTime() > t
      ? message.text
      : null

  return { kind: "normal", isSample, time: formatHM(now, tz), supporting, tanu: tanuView, tanuMessage }
}

function isLinked(now: Date, input: Input, config: Config): boolean {
  const tanu = input.tanu
  if (!tanu) return false
  return now.getTime() - new Date(tanu.updatedAt).getTime() <= config.tanuStaleMinutes * MINUTE
}

function selectTanu(now: Date, input: Input, config: Config): TanuView {
  if (!isLinked(now, input, config) || !input.tanu) return { pose: "sleeping", label: null }
  switch (input.tanu.state) {
    case "working":
      return { pose: "working", label: "調べもの中" }
    case "needs-confirmation":
      return { pose: "needs-confirmation", label: "確認待ち" }
    default:
      return { pose: "idle", label: null }
  }
}

function selectWeather(now: Date, departure: Date, input: Input, config: Config): string | null {
  const w = input.weather
  if (!w) return null
  const fresh = now.getTime() - new Date(w.fetchedAt).getTime() <= config.weatherMaxAgeMinutes * MINUTE
  const covers =
    new Date(w.validFrom).getTime() <= departure.getTime() && departure.getTime() < new Date(w.validTo).getTime()
  if (!fresh || !covers) return null
  return `${Math.round(w.temperatureC)}°C・降水確率${w.precipitationProbability}%`
}
