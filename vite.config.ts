import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// mode "standalone": JS と CSS を index.html 1枚に埋め込む。サーバー無しで file:// から開ける（設計書 §3 (B)）。
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), tailwindcss(), ...(mode === 'standalone' ? [viteSingleFile()] : [])],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  build: mode === 'standalone' ? { outDir: 'dist-local' } : {},
}))
