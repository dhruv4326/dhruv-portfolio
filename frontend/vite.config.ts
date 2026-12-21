import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The resume button appears only when a PDF is in frontend/public (it must not contain the phone number).
const hasResume = existsSync(fileURLToPath(new URL('./public/resume.pdf', import.meta.url)))

export default defineConfig({
  plugins: [react()],
  define: { __HAS_RESUME__: JSON.stringify(hasResume) },
  server: { proxy: { '/api': 'http://127.0.0.1:8010' } },
})
