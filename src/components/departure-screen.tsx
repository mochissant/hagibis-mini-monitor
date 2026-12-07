import type { DepartureView } from "@/domain/select-view"
import { Tanu } from "./tanu"

/**
 * 出発前の画面（docs/design-doc.md §4.3）。主役は「17:05 に出る」。
 * 現在時刻は左上に小さく。大きさ・位置・文言の3つで取り違えを防ぐ。
 */
export function DepartureScreen({ view }: { view: DepartureView }) {
  return (
    <>
      <div className="absolute top-10 left-10 text-corner text-muted-foreground" aria-label={`現在時刻 ${view.currentTime}`}>
        {view.currentTime}
      </div>

      <div className="absolute top-[150px] left-10">
        <div className="flex items-baseline gap-4 text-primary">
          <span className="text-display font-medium tracking-[-0.02em]">{view.departTime}</span>
          <span className="text-display-suffix">に出る</span>
        </div>
        <div className="mt-7 text-supporting text-muted-foreground">{view.remaining}</div>
        {view.weather && <div className="text-supporting text-muted-foreground">{view.weather}</div>}
      </div>

      {view.tanu && <Tanu view={view.tanu} height={104} className="absolute right-10 bottom-8" />}
    </>
  )
}
