import { describe, expect, it } from "vitest"
import { interpretTanuResponse } from "@/hooks/use-remote-tanu"

describe("受け口の応答の扱い", () => {
  it("200 で正しい形ならその状態", () => {
    const r = interpretTanuResponse(200, { state: "working", updatedAt: "2026-12-07T05:28:04.002Z" })
    expect(r).toMatchObject({ kind: "set", tanu: { state: "working" } })
  })

  it("404（消された・期限切れ）はすぐ連携なし（寝姿）", () => {
    expect(interpretTanuResponse(404, null)).toEqual({ kind: "set", tanu: null })
  })

  it("一時的な失敗・壊れた応答は前回の値を保つ", () => {
    expect(interpretTanuResponse(500, null)).toEqual({ kind: "keep" })
    expect(interpretTanuResponse(200, { state: "nope" })).toEqual({ kind: "keep" })
    expect(interpretTanuResponse(200, null)).toEqual({ kind: "keep" })
  })
})
