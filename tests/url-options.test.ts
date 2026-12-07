import { describe, expect, it } from "vitest"
import { readUrlOptions } from "@/data/url-options"

describe("URL の指定", () => {
  it("何も無ければ既定", () => {
    expect(readUrlOptions("")).toEqual({
      scenario: "normal",
      now: null,
      theme: null,
      timeZone: null,
      wakeLock: true,
      tanuUrl: null,
      miniDisplay: false,
    })
  })

  it("知らない場面・壊れた時刻・不正なタイムゾーンは無視", () => {
    const o = readUrlOptions("?scenario=nope&now=yesterday&tz=Mars/Base")
    expect(o).toMatchObject({ scenario: "normal", now: null, timeZone: null })
  })

  it("たぬの受け口は http(s) のみ", () => {
    expect(readUrlOptions("?tanu=https%3A%2F%2Fexample.com%2Ftanu").tanuUrl).toBe("https://example.com/tanu")
    expect(readUrlOptions("?tanu=javascript%3Aalert(1)").tanuUrl).toBeNull()
    expect(readUrlOptions("?tanu=file%3A%2F%2F%2Fetc%2Fpasswd").tanuUrl).toBeNull()
  })

  it("指定を読む", () => {
    const o = readUrlOptions("?scenario=departure&now=2026-12-07T16:40:00%2B09:00&theme=night&tz=Asia/Tokyo&wakelock=off")
    expect(o).toMatchObject({ scenario: "departure", theme: "night", timeZone: "Asia/Tokyo", wakeLock: false })
    expect(o.now?.toISOString()).toBe("2026-12-07T07:40:00.000Z")
  })
})
