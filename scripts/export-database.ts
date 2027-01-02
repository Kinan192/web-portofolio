// Salinan database yang utuh dalam satu file, aman dijalankan saat situs menyala.
// Dipakai untuk memindahkan isi ke server dan untuk cadangan: npm run db:export [-- <file tujuan>]
import { existsSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { createClient } from '@libsql/client'
import { databasePath, databaseUrl } from './lib/database.mjs'

const stamp = new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')
const target = resolve(process.argv[2] ?? join(dirname(databasePath()), 'export', `portofolio-${stamp}.db`))
if (!existsSync(databasePath())) throw new Error(`Database ${databasePath()} tidak ditemukan.`)
if (existsSync(target)) throw new Error(`${target} sudah ada. Hapus atau pilih nama lain.`)
mkdirSync(dirname(target), { recursive: true })

const source = createClient({ url: databaseUrl() })
await source.execute({ sql: 'VACUUM INTO ?', args: [target] })
source.close()
// Login yang sedang aktif tidak ikut disalin; akunnya tetap ada.
const copy = createClient({ url: databaseUrl(target) })
await copy.executeMultiple('DELETE FROM session; DELETE FROM rate_limit; VACUUM;')
copy.close()
console.log(`Tersimpan: ${target}`)
