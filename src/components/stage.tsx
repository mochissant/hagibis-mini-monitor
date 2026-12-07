import { useEffect, useState, type ReactNode } from "react"

export const STAGE_WIDTH = 960
export const STAGE_HEIGHT = 640

/**
 * 960×640 の固定の舞台を、縦横比を保って画面いっぱいに拡大縮小する（scale-to-fit）。
 * 縦横比が違う画面（Mac が 960×540 と誤認識したとき等）では余白を背景色で埋める。
 */
export function Stage({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const update = () =>
      setScale(Math.min(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT))
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [])

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden bg-background">
      <div
        className="relative shrink-0 overflow-hidden bg-background text-foreground"
        style={{ width: STAGE_WIDTH, height: STAGE_HEIGHT, transform: `scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  )
}
