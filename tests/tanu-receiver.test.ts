import { describe, expect, it } from "vitest"
import worker, { type Env, type KV } from "../workers/tanu-receiver/src/index"
import { tanuSchema } from "@/data/schema"

const TOKEN = "x".repeat(40)

function memoryKV(): KV & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    get: async (k) => data.get(k) ?? null,
    put: async (k, v) => void data.set(k, v),
    delete: async (k) => void data.delete(k),
  }
}

function setup(token = TOKEN) {
  const kv = memoryKV()
  const env: Env = { TANU_KV: kv, TANU_WRITE_TOKEN: token }
  const call = (method: string, init: { body?: string; auth?: string; path?: string } = {}) =>
    worker.fetch(
      new Request(`https://example.workers.dev${init.path ?? "/tanu"}`, {
        method,
        body: init.body,
        headers: init.auth ? { Authorization: init.auth } : {},
      }),
      env,
    )
  return { kv, call }
}

describe("たぬの受け口", () => {
  it("鍵付きで書くと、公開の GET で状態と時刻だけが読める", async () => {
    const { call } = setup()
    const put = await call("PUT", { body: '{"state":"working"}', auth: `Bearer ${TOKEN}` })
    expect(put.status).toBe(200)

    const get = await call("GET")
    expect(get.status).toBe(200)
    expect(get.headers.get("Access-Control-Allow-Origin")).toBe("*")
    expect(get.headers.get("Cache-Control")).toBe("no-store")
    const body = await get.json()
    expect(Object.keys(body).sort()).toEqual(["state", "updatedAt"])
    // 時計側のスキーマで読める
    expect(tanuSchema.safeParse(body).success).toBe(true)
  })

  it("鍵が無い・違うと書けない", async () => {
    const { call, kv } = setup()
    expect((await call("PUT", { body: '{"state":"working"}' })).status).toBe(401)
    expect((await call("PUT", { body: '{"state":"working"}', auth: `Bearer ${"y".repeat(40)}` })).status).toBe(401)
    expect((await call("DELETE")).status).toBe(401)
    expect(kv.data.size).toBe(0)
  })

  it("鍵が未設定・短すぎるなら書き込みは全部拒否", async () => {
    const { call } = setup("short")
    expect((await call("PUT", { body: '{"state":"working"}', auth: "Bearer short" })).status).toBe(401)
  })

  it("state 以外の項目（作業名・一言など）は受け付けない", async () => {
    const { call, kv } = setup()
    const auth = `Bearer ${TOKEN}`
    for (const body of [
      '{"state":"working","task":"秘密の作業"}',
      '{"state":"working","message":{"text":"やあ"}}',
      '{"state":"sleeping"}',
      '{"state":"working","updatedAt":"2020-01-01T00:00:00Z"}',
      "not json",
      "[]",
    ]) {
      expect((await call("PUT", { body, auth })).status).toBe(400)
    }
    expect(kv.data.size).toBe(0)
  })

  it("大きすぎる本文は拒否", async () => {
    const { call } = setup()
    expect((await call("PUT", { body: `{"state":"${"a".repeat(300)}"}`, auth: `Bearer ${TOKEN}` })).status).toBe(413)
  })

  it("何も無ければ 404（時計は寝姿のまま）、DELETE で消せる", async () => {
    const { call } = setup()
    expect((await call("GET")).status).toBe(404)
    await call("PUT", { body: '{"state":"idle"}', auth: `Bearer ${TOKEN}` })
    expect((await call("DELETE", { auth: `Bearer ${TOKEN}` })).status).toBe(204)
    expect((await call("GET")).status).toBe(404)
  })

  it("他のパス・メソッドは受け付けない", async () => {
    const { call } = setup()
    expect((await call("GET", { path: "/" })).status).toBe(404)
    expect((await call("POST", { body: "{}" })).status).toBe(405)
  })
})
