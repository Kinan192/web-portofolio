// @ts-check
// Lokasi database dan migrasinya. Berkas .mjs supaya bisa dipakai situs, skrip, dan server.mjs tanpa dikompilasi.
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'

export const databasePath = () => resolve(process.env.DATABASE_PATH || 'data/portofolio.db')
export const databaseUrl = (path = databasePath()) => `file:${path.replaceAll('\\', '/')}`

/** Membuat file database bila belum ada, lalu menjalankan migrasi yang belum pernah dijalankan. */
export async function prepareDatabase(path = databasePath()) {
  mkdirSync(dirname(path), { recursive: true })
  const client = createClient({ url: databaseUrl(path) })
  try {
    // WAL: pengunjung tetap bisa membaca saat dashboard sedang menulis.
    await client.execute('PRAGMA journal_mode = WAL')
    await migrate(drizzle(client), { migrationsFolder: resolve('drizzle') })
  } finally {
    client.close()
  }
}
