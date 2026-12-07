/**
 * たぬの受け口（Cloudflare Worker + KV）。docs/design-doc.md §12。
 *
 * - PUT  /tanu  … 書き込み。Authorization: Bearer <書き込み鍵> が必須。鍵は Worker の Secret（TANU_WRITE_TOKEN）にだけ置く。
 *                 受け付けるのは {"state": "idle" | "working" | "needs-confirmation"} だけ。それ以外の項目があれば 400。
 *                 更新時刻は受け口が付ける（送り手の時計に頼らない）。最新1件だけを保存し、24時間で自動的に消える。
 * - DELETE /tanu … 書き込み鍵で消す（時計は寝姿に戻る）。
 * - GET  /tanu  … 読み取り。**認証なし・公開**（URL を知っていれば誰でも読める）。
 *                 返すのは {"state", "updatedAt"} だけ。公開して困らない短い状態ラベルと時刻しか置かない前提。
 *                 file:// の時計から読むため CORS は *。キャッシュさせない。
 *
 * 作業名・予定・会話・一言（message）は受け付けない（初版の方針）。
 */

export type KV = {
  get(key: string): Promise<string | null>
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
  delete(key: string): Promise<void>
}

export type Env = {
  TANU_KV: KV
  TANU_WRITE_TOKEN: string
}

const KEY = "tanu"
const STATES = ["idle", "working", "needs-confirmation"] as const
type State = (typeof STATES)[number]
const MAX_BODY_BYTES = 256
const TTL_SECONDS = 60 * 60 * 24

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "",
}

function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra },
  })
}

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))
}

/** 長さや一致位置で差が出ないよう、ハッシュ同士を最後まで比べる */
async function tokenMatches(given: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([sha256(given), sha256(expected)])
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

async function authorized(request: Request, env: Env): Promise<boolean> {
  if (!env.TANU_WRITE_TOKEN || env.TANU_WRITE_TOKEN.length < 32) return false // 鍵が未設定・短すぎるなら書き込みは全部拒否
  const header = request.headers.get("Authorization") ?? ""
  const match = /^Bearer (.+)$/.exec(header)
  return match !== null && (await tokenMatches(match[1], env.TANU_WRITE_TOKEN))
}

function parseState(raw: string): State | null {
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    return null
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) return null
  const keys = Object.keys(body)
  if (keys.length !== 1 || keys[0] !== "state") return null // state 以外の項目は受け付けない
  const state = (body as { state: unknown }).state
  return typeof state === "string" && (STATES as readonly string[]).includes(state) ? (state as State) : null
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname !== "/tanu") return json({ error: "not found" }, 404)

    switch (request.method) {
      case "OPTIONS":
        return new Response(null, { status: 204, headers: corsHeaders })

      case "GET": {
        const stored = await env.TANU_KV.get(KEY)
        // 何も無ければ 404。時計は「連携なし（寝姿）」のまま
        return stored ? json(JSON.parse(stored), 200, corsHeaders) : json({ error: "no state" }, 404, corsHeaders)
      }

      case "PUT": {
        if (!(await authorized(request, env))) return json({ error: "unauthorized" }, 401)
        const raw = await request.text()
        if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return json({ error: "too large" }, 413)
        const state = parseState(raw)
        if (!state) return json({ error: 'body must be exactly {"state": "idle" | "working" | "needs-confirmation"}' }, 400)
        const record = { state, updatedAt: new Date().toISOString() }
        await env.TANU_KV.put(KEY, JSON.stringify(record), { expirationTtl: TTL_SECONDS })
        return json(record)
      }

      case "DELETE": {
        if (!(await authorized(request, env))) return json({ error: "unauthorized" }, 401)
        await env.TANU_KV.delete(KEY)
        return new Response(null, { status: 204 })
      }

      default:
        return json({ error: "method not allowed" }, 405, { Allow: "GET, PUT, DELETE, OPTIONS" })
    }
  },
}
