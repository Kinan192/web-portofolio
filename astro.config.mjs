// @ts-check
import { existsSync } from 'node:fs'
import { defineConfig, passthroughImageService } from 'astro/config'
import node from '@astrojs/node'
import react from '@astrojs/react'
import pxToRem from './src/styles/px-to-rem.mjs'

// Di komputer sendiri rahasia dibaca dari .env; di server dari variabel lingkungan.
if (existsSync('.env')) process.loadEnvFile('.env')

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'middleware' }), // dijalankan oleh server.mjs
  image: { service: passthroughImageService() },
  integrations: [react()],
  // Di balik proxy Astro tidak tahu alamat situs yang sebenarnya, jadi asal permintaan diperiksa di middleware.ts.
  security: { checkOrigin: false },
  // Sesi Astro tidak dipakai; login admin memakai Better Auth.
  session: false,
  vite: {
    css: { postcss: { plugins: [pxToRem()] } },
    optimizeDeps: { include: ['pdfjs-dist', 'zod/v4/locales/id.js'] },
    ssr: { external: ['@libsql/client'] },
  },
})
