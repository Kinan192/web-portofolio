// Server produksi: file statis, kompresi, lalu halaman Astro. Dijalankan setelah `npm run build`.
import { createServer } from 'node:http'
import compression from 'compression'
import sirv from 'sirv'
import { prepareDatabase } from './scripts/lib/database.mjs'

await prepareDatabase()
const { handler } = await import('./dist/server/entry.mjs')

const compress = compression()
const files = sirv('dist/client', {
  etag: true,
  // Nama file di /_astro/ berubah setiap isinya berubah, jadi aman disimpan browser selamanya.
  setHeaders: (response, path) => response.setHeader('Cache-Control', path.startsWith('/_astro/') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600'),
})

const server = createServer((request, response) => {
  if (request.url === '/healthz') { response.end('ok'); return }
  compress(request, response, () => files(request, response, () => handler(request, response)))
})
const port = Number(process.env.PORT) || 3000
server.listen(port, process.env.HOST || '0.0.0.0', () => console.log(`Situs berjalan di port ${port}`))

// Dokploy mengirim SIGTERM saat rilis baru: selesaikan permintaan yang berjalan, lalu berhenti.
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref() })
}
