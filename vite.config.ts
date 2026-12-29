import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => {
  const offline = mode === 'poki' || mode === 'ios'
  const outDir = offline ? `dist-${mode}` : 'dist'
  return {
  base: './',
  resolve: { alias: offline ? [{
    find: './game/leaderboard', replacement: fileURLToPath(new URL('./src/game/leaderboardPoki.ts', import.meta.url)),
  }] : [] },
  plugins: [react(), {
    name: 'clean-public-assets',
    writeBundle() {
      if (!offline) return
      // Public includes source references and unused artwork; don't ship them.
      for (const name of ['README.md', 'LayeredBackground.ts', 'layers.json', 'preview-composite.png']) {
        rmSync(fileURLToPath(new URL(`./${outDir}/assets/bcg_layers/${name}`, import.meta.url)), { force: true })
      }
    },
  }],
  build: { outDir },
  }
})
