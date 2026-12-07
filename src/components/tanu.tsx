import { Badge } from "@/components/ui/badge"
import type { TanuView } from "@/domain/select-view"
import { cn } from "@/lib/utils"

/**
 * たぬ。reference/spritesheet.webp から切り出した4コマ（public/tanu/poses.webp）を1コマだけ静止表示する。
 * コマ送りはしない（常時アニメなし）。姿勢だけに頼らず、必要ならラベルを添える。
 */
const FRAME_W = 192
const FRAME_H = 208
const FRAMES: Record<TanuView["pose"], number> = { sleeping: 0, idle: 1, working: 2, "needs-confirmation": 3 }
const SRC = `${import.meta.env.BASE_URL}tanu/poses.webp`

export function Tanu({ view, height, className }: { view: TanuView; height: number; className?: string }) {
  const scale = height / FRAME_H
  const width = Math.round(FRAME_W * scale)
  return (
    <div className={cn("flex flex-col items-center gap-2", className)}>
      {view.label && (
        <Badge variant="secondary" className="h-auto rounded-sm px-3 py-1 text-tanu! font-normal text-foreground">
          {view.label}
        </Badge>
      )}
      <div
        key={view.pose}
        role="img"
        aria-label={view.label ? `たぬ（${view.label}）` : "たぬ"}
        className="animate-in fade-in duration-200 motion-reduce:animate-none"
        style={{
          width,
          height,
          backgroundImage: `url(${SRC})`,
          backgroundRepeat: "no-repeat",
          backgroundSize: `${FRAME_W * 4 * scale}px ${height}px`,
          backgroundPosition: `${-FRAMES[view.pose] * FRAME_W * scale}px 0`,
        }}
      />
    </div>
  )
}
