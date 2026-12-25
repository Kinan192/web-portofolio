// @ts-check
import { defineConfig } from 'astro/config'
import cloudflare from '@astrojs/cloudflare'
import react from '@astrojs/react'

export default defineConfig({
  output: 'server',
  adapter: cloudflare({ imageService: 'passthrough' }),
  integrations: [react()],
  // Sesi Astro tidak dipakai (login admin memakai tabel `sessions` di D1), jadi tidak perlu binding KV.
  session: false,
})
