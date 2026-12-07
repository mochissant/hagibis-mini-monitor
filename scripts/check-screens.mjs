// 全サンプルの場面を撮影し、はみ出し・スクロールが無いことを確かめる（docs/design-doc.md §8.2）。
// 事前に npm run build。Playwright（npm i -D playwright && npx playwright install chromium）が必要。
import { mkdirSync } from "node:fs"
import { createRequire } from "node:module"
import { preview } from "vite"

const require = createRequire(import.meta.url)
const { chromium } = require("playwright")

const scenarios = [
  "normal", "departure", "after-departure", "no-events", "no-weather",
  "tanu-unknown", "tanu-working", "tanu-confirm", "tanu-message", "tanu-message-expired",
]
const viewports = [
  { name: "960x640", width: 960, height: 640 },
  { name: "1920x1280", width: 1920, height: 1280 },
  { name: "960x540", width: 960, height: 540 }, // Mac が既定で誤認識する解像度
]
const out = "artifacts/screens"
mkdirSync(out, { recursive: true })

const server = await preview({ preview: { port: 4173, strictPort: false } })
const base = server.resolvedUrls.local[0]
const browser = await chromium.launch()
const problems = []

for (const vp of viewports) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } })
  for (const theme of ["day", "night"]) {
    for (const s of scenarios) {
      if (theme === "night" && !["normal", "departure"].includes(s)) continue
      await page.goto(`${base}?scenario=${s}&now=2026-12-07T16:40:00%2B09:00&tz=Asia/Tokyo&theme=${theme}&wakelock=off`)
      await page.waitForTimeout(300)
      const [sw, sh, iw, ih] = await page.evaluate(() => [
        document.documentElement.scrollWidth, document.documentElement.scrollHeight, innerWidth, innerHeight,
      ])
      if (sw > iw || sh > ih) problems.push(`${vp.name} ${theme} ${s}: scroll ${sw}x${sh} > ${iw}x${ih}`)
      await page.screenshot({ path: `${out}/${vp.name}-${theme}-${s}.png` })
    }
  }
  await page.close()
}

await browser.close()
server.httpServer.close()
if (problems.length) {
  console.error(problems.join("\n"))
  process.exit(1)
}
console.log(`check:screens OK（${out} に保存）`)
