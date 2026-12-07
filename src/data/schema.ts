import { z } from "zod"

/**
 * 入力データの定義（docs/design-doc.md §5.2）。
 * - 予定名・場所・本文などの項目は持たない。入っていても捨てる（z.object は未知のキーを落とす）。
 * - 部分的に壊れていたら、その部分だけ「無い」として扱う（.catch）。時計は必ず出す。
 */
const isoDateTime = z.iso.datetime({ offset: true })

export const tanuMessageSchema = z.object({
  text: z.string().min(1).max(16).regex(/^[^\n\r]*$/), // 1行・16文字まで。超えたら出さない（途中で切らない）
  expiresAt: isoDateTime,
})

export const tanuSchema = z.object({
  state: z.enum(["idle", "working", "needs-confirmation"]),
  updatedAt: isoDateTime,
  message: tanuMessageSchema.nullable().default(null).catch(null),
})

export const weatherSchema = z.object({
  fetchedAt: isoDateTime,
  validFrom: isoDateTime,
  validTo: isoDateTime,
  temperatureC: z.number(),
  precipitationProbability: z.number().int().min(0).max(100),
})

export const inputSchema = z.object({
  source: z.enum(["sample", "live"]),
  departures: z.array(z.object({ departAt: isoDateTime })).default([]).catch([]),
  events: z.array(z.object({ startsAt: isoDateTime })).default([]).catch([]),
  weather: weatherSchema.nullable().default(null).catch(null),
  tanu: tanuSchema.nullable().default(null).catch(null),
})

export type Input = z.infer<typeof inputSchema>
export type Tanu = z.infer<typeof tanuSchema>
export type Weather = z.infer<typeof weatherSchema>

/** 入力が丸ごと読めないときの値。時計だけを出す。 */
export const emptyInput: Input = {
  source: "sample",
  departures: [],
  events: [],
  weather: null,
  tanu: null,
}

export function parseInput(raw: unknown): Input {
  const result = inputSchema.safeParse(raw)
  return result.success ? result.data : emptyInput
}
