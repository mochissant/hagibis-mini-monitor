import { useEffect, useState } from "react"

const KEY = "tanu-clock:theme"

/** 夜モード。?theme= が優先、無ければ保存値。キー N で切り替え（保存する）。 */
export function useNight(fromUrl: "day" | "night" | null): boolean {
  const [night, setNight] = useState(() => (fromUrl ?? localStorage.getItem(KEY)) === "night")

  useEffect(() => {
    document.documentElement.classList.toggle("night", night)
  }, [night])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "n" && e.key !== "N") return
      setNight((v) => {
        localStorage.setItem(KEY, v ? "day" : "night")
        return !v
      })
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  return night
}
