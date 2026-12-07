const formatters = new Map<string, Intl.DateTimeFormat>()

/** 24時間・秒なしの "HH:mm"。timeZone が "local" なら端末の時刻。 */
export function formatHM(date: Date, timeZone: string): string {
  const key = timeZone
  let f = formatters.get(key)
  if (!f) {
    f = new Intl.DateTimeFormat("ja-JP", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      ...(timeZone === "local" ? {} : { timeZone }),
    })
    formatters.set(key, f)
  }
  return f.format(date)
}

/** 残り分数（切り上げ）。24分50秒 → 25。 */
export function minutesUntil(target: Date, now: Date): number {
  return Math.ceil((target.getTime() - now.getTime()) / 60_000)
}

export const MINUTE = 60_000
