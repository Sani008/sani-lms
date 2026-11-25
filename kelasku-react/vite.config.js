import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    server: {
      // hanya untuk pengembangan lokal; production memakai reverse proxy /api
      proxy: { '/api': env.DEV_API_TARGET || 'http://127.0.0.1:3001' },
    },
  }
})
