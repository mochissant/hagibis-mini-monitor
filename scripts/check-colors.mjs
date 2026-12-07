// 色の直書きを検出する（DESIGN.md「色は必ずトークン経由」）。色を書いてよいのは src/index.css だけ。
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"

const pattern = /#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch|oklab)\(/
const allowed = new Set([join("src", "index.css")])
const bad = []

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p)
    else if (/\.(tsx?|css)$/.test(name) && !allowed.has(p)) {
      readFileSync(p, "utf8").split("\n").forEach((line, i) => {
        if (pattern.test(line)) bad.push(`${p}:${i + 1}: ${line.trim()}`)
      })
    }
  }
}
walk("src")
if (bad.length) {
  console.error("色の直書きがあります（src/index.css のトークンを使ってください）:\n" + bad.join("\n"))
  process.exit(1)
}
console.log("check:colors OK")
