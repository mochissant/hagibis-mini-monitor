import { useEffect, useState } from "react"

/**
 * 現在時刻。毎回 Date.now() から作り直す（足し算で時計を進めない）。
 * 次の分の境目で更新し、スリープ・タブ復帰（visibilitychange / focus / pageshow）でも即再計算する。
 * offsetMs は ?now= で疑似時刻を使うときのずれ。
 */
export function useNow(offsetMs: number): Date {
  const [now, setNow] = useState(() => new Date(Date.now() + offsetMs))

  useEffect(() => {
    let timer: number | undefined
    const tick = () => {
      const current = Date.now() + offsetMs
      setNow(new Date(current))
      window.clearTimeout(timer)
      timer = window.setTimeout(tick, 60_000 - (current % 60_000) + 50)
    }
    const onWake = () => {
      if (document.visibilityState === "visible") tick()
    }
    tick()
    document.addEventListener("visibilitychange", onWake)
    window.addEventListener("focus", onWake)
    window.addEventListener("pageshow", onWake)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener("visibilitychange", onWake)
      window.removeEventListener("focus", onWake)
      window.removeEventListener("pageshow", onWake)
    }
  }, [offsetMs])

  return now
}
