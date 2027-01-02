// Menyiapkan database: membuat file-nya bila belum ada dan menjalankan migrasi baru. Jalan otomatis sebelum `npm run dev`.
import { databasePath, prepareDatabase } from './lib/database.mjs'

await prepareDatabase()
console.log(`Database siap: ${databasePath()}`)
