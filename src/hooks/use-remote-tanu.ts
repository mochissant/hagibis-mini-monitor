import { useEffect, useState } from "react"
import { tanuSchema, type Tanu } from "@/data/schema"

/**
 * たぬ（ChatGPT の Dot）の状態を受け口から取得する（docs/design-doc.md §12）。
 * 受け口は §12.2 の JSON（最新1件）を返す URL。1分ごと＋復帰時に取りに行く。
 * - 取得や検査に失敗したら前回の値を保つ。古さは updatedAt / expiresAt で selectView が判定する
 *   （古い状態は「連携なし」、期限切れの一言は出さない）。
 * - url が null なら何もしない（サンプルのまま）。
 */
export function useRemoteTanu(url: string | null): Tanu | null {
  const [tanu, setTanu] = useState<Tanu | null>(null)

  useEffect(() => {
    if (!url) return
    let cancelled = false
    const load = async () => {
      try {
        const res = await fetch(url, { cache: "no-store" })
        if (!res.ok) return
        const parsed = tanuSchema.safeParse(await res.json())
        if (parsed.success && !cancelled) setTanu(parsed.data)
      } catch {
        // 通信失敗は無視（前回の値を保つ）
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
