// Versi produksi di komputer sendiri: http://127.0.0.1:4322 (npm run preview)
process.env.PORT = '4322'
process.env.HOST = '127.0.0.1'
process.env.SITE_URL = 'http://127.0.0.1:4322'
await import('../server.mjs')
