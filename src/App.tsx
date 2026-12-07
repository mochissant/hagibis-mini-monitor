import { useEffect, useMemo } from "react"
import { Badge } from "@/components/ui/badge"
import { ClockScreen } from "@/components/clock-screen"
import { DepartureScreen } from "@/components/departure-screen"
import { Stage } from "@/components/stage"
import { buildSample } from "@/data/samples"
import { parseInput } from "@/data/schema"
import { readUrlOptions } from "@/data/url-options"
import { defaultConfig } from "@/domain/config"
import { selectView } from "@/domain/select-view"
import { useFullscreenKey } from "@/hooks/use-fullscreen-key"
import { useNight } from "@/hooks/use-night"
import { useNow } from "@/hooks/use-now"
import { useRemoteTanu } from "@/hooks/use-remote-tanu"
import { useWakeLock } from "@/hooks/use-wake-lock"

/** mac/hammerspoon/tanu-clock.lua の windowTitle と一致させる */
export const MINI_WINDOW_TITLE = "たぬの卓上時計（ミニモニター）"

export default function App() {
  const options = useMemo(() => readUrlOptions(window.location.search), [])
  const offsetMs = useMemo(() => (options.now ? options.now.getTime() - Date.now() : 0), [options])
  // サンプルは開いた時点（または ?now=）を基準に一度だけ作る
  const input = useMemo(
    () => parseInput(buildSample(options.scenario, new Date(Date.now() + offsetMs))),
    [options, offsetMs],
  )
  const config = useMemo(
    () => ({ ...defaultConfig, timeZone: options.timeZone ?? defaultConfig.timeZone }),
    [options],
  )

  // Hammerspoon はこの名前のウインドウだけを動かす・閉じる（普通のタブで開いた時計を巻き込まない）
  useEffect(() => {
    if (options.miniDisplay) document.title = MINI_WINDOW_TITLE
  }, [options])

  const remoteTanu = useRemoteTanu(options.tanuUrl)
  const now = useNow(offsetMs)
  const night = useNight(options.theme)
  useWakeLock(options.wakeLock)
  useFullscreenKey()

  // 受け口があれば、たぬだけ実データに差し替える（他はサンプルのまま。「試作・サンプル」も出したまま）
  const merged = options.tanuUrl ? { ...input, tanu: remoteTanu } : input
  const view = selectView(now, merged, config, { night })

  return (
    <Stage>
      <div key={view.kind} className="absolute inset-0 animate-in fade-in duration-200 motion-reduce:animate-none">
        {view.kind === "departure" ? <DepartureScreen view={view} /> : <ClockScreen view={view} />}
      </div>
      {view.isSample && (
        <Badge
          variant="secondary"
          className="absolute top-10 right-10 h-auto rounded-sm px-3 py-1 text-label! font-normal text-muted-foreground"
        >
          試作・サンプル
        </Badge>
      )}
    </Stage>
  )
}
