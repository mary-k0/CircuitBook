import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5199, fs: { strict: false } },
  build: { target: 'es2022', chunkSizeWarningLimit: 3000 },
})
