import { useEffect, useState } from "react"
import { tanuSchema, type Tanu } from "@/data/schema"

/** 取得結果の扱い。"keep" は前回の値を保つ（一時的な失敗）。 */
export type RemoteTanuResult = { kind: "set"; tanu: Tanu | null } | { kind: "keep" }

/**
 * 受け口の応答を解釈する（React に依存しない）。
 * - 200 で検査に通る → その状態
 * - 404 → 受け口に状態が無い（消された・期限切れ）＝連携なし。すぐ寝姿に戻す
 * - それ以外（通信失敗・5xx・検査に通らない）→ 前回の値を保つ。古さは updatedAt で selectView が判定する
 */
export function interpretTanuResponse(status: number, body: unknown): RemoteTanuResult {
  if (status === 404) return { kind: "set", tanu: null }
  if (status !== 200) return { kind: "keep" }
  const parsed = tanuSchema.safeParse(body)
  return parsed.success ? { kind: "set", tanu: parsed.data } : { kind: "keep" }
}

/**
 * たぬ（ChatGPT の Dot）の状態を受け口から取得する（docs/design-doc.md §12）。
 * 1分ごと＋復帰時に取りに行く。url が null なら何もしない（サンプルのまま）。
 */
export function useRemoteTanu(url: string | null): Tanu | null {
  const [tanu, setTanu] = useState<Tanu | null>(null)

  useEffect(() => {
    if (!url) return
    let cancelled = false
    const load = async () => {
      try {
        const res = await fetch(url, { cache: "no-store" })
        const body: unknown = res.status === 200 ? await res.json().catch(() => null) : null
        const result = interpretTanuResponse(res.status, body)
        if (result.kind === "set" && !cancelled) setTanu(result.tanu)
      } catch {
        // 通信失敗は前回の値を保つ
      }
    }
    const onWake = () => {
      if (document.visibilityState === "visible") void load()
    }
    void load()
    const timer = window.setInterval(load, 60_000)
    document.addEventListener("visibilitychange", onWake)
    return () => {
      cancelled = true
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", onWake)
    }
  }, [url])

  return tanu
}
