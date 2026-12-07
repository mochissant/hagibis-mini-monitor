import type { NormalView } from "@/domain/select-view"
import { Tanu } from "./tanu"

/** ふだんの画面（docs/design-doc.md §4.2）。強調は現在時刻ひとつだけ。 */
export function ClockScreen({ view }: { view: NormalView }) {
  return (
    <>
      <div className="absolute top-[96px] left-10">
        <div className="text-display font-medium tracking-[-0.02em] text-primary">{view.time}</div>
        {view.supporting && <div className="mt-8 text-supporting text-muted-foreground">{view.supporting}</div>}
      </div>

      {(view.tanu || view.tanuMessage) && (
        <div className="absolute right-10 bottom-8 left-10 flex items-end justify-between gap-6">
          <div className="text-tanu text-muted-foreground">{view.tanuMessage}</div>
          {view.tanu && <Tanu view={view.tanu} height={160} />}
        </div>
      )}
    </>
  )
}
