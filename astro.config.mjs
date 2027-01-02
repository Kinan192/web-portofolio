// @ts-check
import { defineConfig } from 'astro/config'
import cloudflare from '@astrojs/cloudflare'
import react from '@astrojs/react'
import pxToRem from './src/styles/px-to-rem.mjs'

export default defineConfig({
  output: 'server',
  adapter: cloudflare({ imageService: 'passthrough' }),
  integrations: [react()],
  // Sesi Astro tidak dipakai (login admin memakai Better Auth dengan D1), jadi tidak perlu binding KV.
  session: false,
  // Paket yang dipakai server disiapkan sejak awal. Tanpa ini, Vite menemukannya di tengah permintaan pertama
  // setelah `npm install`, memuat ulang mesin Workers, dan halaman gagal dengan "fetch failed".
  vite: {
    css: { postcss: { plugins: [pxToRem()] } },
    optimizeDeps: {
      include: [
        'better-auth', 'better-auth/client', '@better-auth/drizzle-adapter',
        'drizzle-orm', 'drizzle-orm/d1', 'drizzle-orm/sqlite-core',
        'hono', 'marked', 'sanitize-html', 'zod', 'zod/v4/locales/id.js',
        'pdfjs-dist',
      ],
    },
  },
})
