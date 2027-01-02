// Menjalankan satu file SQL ke database: npx tsx scripts/run-sql.ts <file.sql>
import { readFileSync } from 'node:fs'
import { createClient } from '@libsql/client'
import { databasePath, databaseUrl, prepareDatabase } from './lib/database.mjs'

const file = process.argv[2]
if (!file) throw new Error('Sebutkan file SQL yang akan dijalankan.')
await prepareDatabase()
const client = createClient({ url: databaseUrl() })
await client.executeMultiple(`BEGIN;\n${readFileSync(file, 'utf8')}\nCOMMIT;`)
client.close()
console.log(`${file} selesai dijalankan di ${databasePath()}`)
