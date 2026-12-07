import { describe, expect, it } from "vitest"
import { buildSample } from "@/data/samples"
import { emptyInput, parseInput, type Input } from "@/data/schema"
import { defaultConfig } from "@/domain/config"
import { selectView } from "@/domain/select-view"

const tokyo = { ...defaultConfig, timeZone: "Asia/Tokyo" }
const day = { night: false }
const T = new Date("2026-12-07T16:40:00+09:00")
const at = (min: number, base = T) => new Date(base.getTime() + min * 60_000).toISOString()
const input = (patch: Partial<Input>): Input => ({ ...emptyInput, ...patch })

describe("出発前の画面", () => {
  it("出発30分前ちょうどで出発画面になる", () => {
    const v = selectView(T, input({ departures: [{ departAt: at(30) }] }), tokyo, day)
    expect(v.kind).toBe("departure")
    if (v.kind === "departure") {
      expect(v.departTime).toBe("17:10")
      expect(v.currentTime).toBe("16:40")
      expect(v.remaining).toBe("あと30分")
    }
  })

  it("31分前ではならない", () => {
    expect(selectView(T, input({ departures: [{ departAt: at(31) }] }), tokyo, day).kind).toBe("normal")
  })

  it("出発時刻ちょうどで終わる（あと0分・マイナスを出さない）", () => {
    expect(selectView(T, input({ departures: [{ departAt: at(0) }] }), tokyo, day).kind).toBe("normal")
    expect(selectView(T, input({ departures: [{ departAt: at(-5) }] }), tokyo, day).kind).toBe("normal")
  })

  it("残り時間は切り上げ（24分50秒 → 25分）", () => {
    const now = new Date(T.getTime() + 10_000)
    const v = selectView(now, input({ departures: [{ departAt: at(25) }] }), tokyo, day)
    expect(v.kind === "departure" && v.remaining).toBe("あと25分")
  })

  it("複数あれば最も早いもの", () => {
    const v = selectView(T, input({ departures: [{ departAt: at(20) }, { departAt: at(10) }] }), tokyo, day)
    expect(v.kind === "departure" && v.departTime).toBe("16:50")
  })

  it("予定の開始時刻から出発時刻を作らない", () => {
    const v = selectView(T, input({ events: [{ startsAt: at(20) }] }), tokyo, day)
    expect(v.kind).toBe("normal")
  })
})

describe("天気", () => {
  const weather = {
    fetchedAt: at(-30),
    validFrom: at(-60),
    validTo: at(300),
    temperatureC: 12.6,
    precipitationProbability: 50,
  }
  const dep = [{ departAt: at(25) }]

  it("有効なら1行で出す", () => {
    const v = selectView(T, input({ departures: dep, weather }), tokyo, day)
    expect(v.kind === "departure" && v.weather).toBe("13°C・降水確率50%")
  })

  it("validTo が出発時刻以前なら出さない", () => {
    const v = selectView(T, input({ departures: dep, weather: { ...weather, validTo: at(25) } }), tokyo, day)
    expect(v.kind === "departure" && v.weather).toBeNull()
  })

  it("取得が古ければ出さない", () => {
    const v = selectView(T, input({ departures: dep, weather: { ...weather, fetchedAt: at(-361) } }), tokyo, day)
    expect(v.kind === "departure" && v.weather).toBeNull()
  })

  it("無ければ出さない（「雨なし」にしない）", () => {
    const v = selectView(T, input({ departures: dep }), tokyo, day)
    expect(v.kind === "departure" && v.weather).toBeNull()
  })
})

describe("ふだんの画面", () => {
  it("60分以内の予定だけ「次の予定まで」", () => {
    expect(selectView(T, input({ events: [{ startsAt: at(25) }] }), tokyo, day)).toMatchObject({
      kind: "normal",
      time: "16:40",
      supporting: "次の予定まで あと25分",
    })
    expect(selectView(T, input({ events: [{ startsAt: at(61) }] }), tokyo, day)).toMatchObject({ supporting: null })
    expect(selectView(T, input({ events: [{ startsAt: at(0) }] }), tokyo, day)).toMatchObject({ supporting: null })
  })

  it("日付をまたいでも24時間表示", () => {
    const late = new Date("2026-12-07T23:59:30+09:00")
    expect(selectView(late, emptyInput, tokyo, day)).toMatchObject({ time: "23:59" })
    expect(selectView(new Date("2026-12-08T00:05:00+09:00"), emptyInput, tokyo, day)).toMatchObject({ time: "00:05" })
  })
})

describe("たぬ", () => {
  const linked = (state: "idle" | "working" | "needs-confirmation", updatedMin = -1) => ({
    state,
    updatedAt: at(updatedMin),
    message: null,
  })

  it("連携なしは寝姿・ラベルなし", () => {
    expect(selectView(T, emptyInput, tokyo, day)).toMatchObject({ tanu: { pose: "sleeping", label: null } })
  })

  it("更新が途切れたら（10分超）寝姿に戻る", () => {
    const v = selectView(T, input({ tanu: linked("working", -11) }), tokyo, day)
    expect(v).toMatchObject({ tanu: { pose: "sleeping", label: null } })
    expect(selectView(T, input({ tanu: linked("working", -10) }), tokyo, day)).toMatchObject({ tanu: { pose: "working" } })
  })

  it("連携ありの待機中は起きた姿", () => {
    expect(selectView(T, input({ tanu: linked("idle") }), tokyo, day)).toMatchObject({ tanu: { pose: "idle", label: null } })
  })

  it("作業中・確認待ちはラベル付き", () => {
    expect(selectView(T, input({ tanu: linked("working") }), tokyo, day)).toMatchObject({
      tanu: { pose: "working", label: "調べもの中" },
    })
    expect(selectView(T, input({ tanu: linked("needs-confirmation") }), tokyo, day)).toMatchObject({
      tanu: { pose: "needs-confirmation", label: "確認待ち" },
    })
  })

  it("一言は期限内だけ、補足と重なったら出さない", () => {
    const message = { text: "そろそろお茶にしよう", expiresAt: at(60) }
    const tanu = { ...linked("idle"), message }
    expect(selectView(T, input({ tanu }), tokyo, day)).toMatchObject({ tanuMessage: "そろそろお茶にしよう" })
    expect(
      selectView(T, input({ tanu: { ...tanu, message: { ...message, expiresAt: at(0) } } }), tokyo, day),
    ).toMatchObject({ tanuMessage: null })
    expect(selectView(T, input({ tanu, events: [{ startsAt: at(25) }] }), tokyo, day)).toMatchObject({
      tanuMessage: null,
    })
  })

  it("状態が古ければ一言も出さない", () => {
    const tanu = { ...linked("idle", -11), message: { text: "古い一言", expiresAt: at(60) } }
    expect(selectView(T, input({ tanu }), tokyo, day)).toMatchObject({ tanuMessage: null })
  })
})

describe("夜モード", () => {
  it("ふだんは時計だけ", () => {
    const v = selectView(T, input({ events: [{ startsAt: at(25) }], tanu: { state: "working", updatedAt: at(-1), message: null } }), tokyo, { night: true })
    expect(v).toMatchObject({ kind: "normal", supporting: null, tanu: null, tanuMessage: null })
  })

  it("出発前は出す（たぬは隠す）", () => {
    const v = selectView(T, input({ departures: [{ departAt: at(25) }] }), tokyo, { night: true })
    expect(v).toMatchObject({ kind: "departure", tanu: null })
  })
})

describe("入力の検査", () => {
  it("予定名など余計な項目は捨てる", () => {
    const parsed = parseInput({
      source: "live",
      events: [{ startsAt: at(25), title: "秘密の会議", location: "住所" }],
    })
    expect(parsed.events[0]).toEqual({ startsAt: at(25) })
    expect(JSON.stringify(selectView(T, parsed, tokyo, day))).not.toContain("秘密")
  })

  it("一言が長すぎ・改行入りなら一言だけ捨てる（途中で切らない）", () => {
    const tanu = { state: "idle", updatedAt: at(-1), message: { text: "あ".repeat(17), expiresAt: at(60) } }
    expect(parseInput({ source: "live", tanu }).tanu).toMatchObject({ state: "idle", message: null })
    const tanu2 = { ...tanu, message: { text: "一行目\n二行目", expiresAt: at(60) } }
    expect(parseInput({ source: "live", tanu: tanu2 }).tanu?.message).toBeNull()
  })

  it("壊れた入力でも時計は出る", () => {
    const parsed = parseInput({ nonsense: true })
    expect(selectView(T, parsed, tokyo, day)).toMatchObject({ kind: "normal", time: "16:40" })
  })

  it("壊れた天気は天気だけ捨てる", () => {
    const parsed = parseInput({ source: "live", departures: [{ departAt: at(25) }], weather: { temperatureC: "warm" } })
    expect(parsed.weather).toBeNull()
    expect(parsed.departures).toHaveLength(1)
  })

  it("サンプルは「試作・サンプル」扱い", () => {
    expect(selectView(T, parseInput(buildSample("normal", T)), tokyo, day).isSample).toBe(true)
    expect(selectView(T, parseInput({ source: "live" }), tokyo, day).isSample).toBe(false)
  })
})

describe("サンプルの場面", () => {
  const view = (name: Parameters<typeof buildSample>[0]) => selectView(T, parseInput(buildSample(name, T)), tokyo, day)
  it.each([
    ["normal", { kind: "normal", supporting: "次の予定まで あと25分" }],
    ["departure", { kind: "departure", remaining: "あと25分", weather: "13°C・降水確率50%" }],
    ["after-departure", { kind: "normal" }],
    ["no-events", { kind: "normal", supporting: null }],
    ["no-weather", { kind: "departure", weather: null }],
    ["tanu-unknown", { tanu: { pose: "sleeping", label: null } }],
    ["tanu-working", { tanu: { pose: "working" } }],
    ["tanu-confirm", { tanu: { pose: "needs-confirmation" } }],
    ["tanu-message", { tanuMessage: "そろそろお茶にしよう" }],
    ["tanu-message-expired", { tanuMessage: null }],
  ] as const)("%s", (name, expected) => {
    expect(view(name)).toMatchObject(expected)
  })
})
