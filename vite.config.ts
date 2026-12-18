import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const buildId = process.env.VITE_BUILD_ID ?? Date.now().toString()

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'game-version',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'version.json',
          source: JSON.stringify({ version: buildId }),
        })
      },
    },
  ],
  base: './',
  define: {
    __GAME_BUILD_ID__: JSON.stringify(buildId),
  },
  build: {
    outDir: 'docs',
  },
})
