/** 設定（docs/design-doc.md §5.3）。数値は要確認のものを含む初期値。 */
export type Config = {
  /** "local" は Mac の時刻。固定するなら IANA 名（初期値は Asia/Tokyo を想定） */
  timeZone: "local" | string
  departureLeadMinutes: number
  eventSoonMinutes: number
  weatherMaxAgeMinutes: number
  tanuStaleMinutes: number
}

export const defaultConfig: Config = {
  timeZone: "local",
  departureLeadMinutes: 30,
  eventSoonMinutes: 60,
  weatherMaxAgeMinutes: 360,
  tanuStaleMinutes: 10,
}
