import { useEffect } from "react"

/**
 * 画面を消さない（Screen Wake Lock API、ブラウザ標準）。
 * ページが表示されている間だけ有効で、閉じれば解除される。Mac の省エネ設定は変えない。
 * 対応していないブラウザでは何もしない。
 */
export function useWakeLock(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || !("wakeLock" in navigator)) return
    let sentinel: WakeLockSentinel | null = null
    let cancelled = false
    const request = async () => {
      if (document.visibilityState !== "visible" || sentinel) return
      try {
        sentinel = await navigator.wakeLock.request("screen")
        sentinel.addEventListener("release", () => {
          sentinel = null
        })
        if (cancelled) void sentinel.release()
      } catch {
        // 拒否されても時計は動く
      }
    }
    void request()
    document.addEventListener("visibilitychange", request)
    return () => {
      cancelled = true
      document.removeEventListener("visibilitychange", request)
      void sentinel?.release()
    }
  }, [enabled])
}
