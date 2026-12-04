import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 4173,
    host: true,
    // Rust API (npm run api) for the Level 4 AI routes.
    proxy: { '/api': 'http://localhost:8080' },
  },
})
