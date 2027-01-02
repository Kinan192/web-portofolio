// Membuat akun admin Better Auth, atau mengganti email/password-nya (akun lama diganti, semua perangkat keluar).
// Di komputer sendiri maupun di terminal container Dokploy: npm run admin:create
import { createClient } from '@libsql/client'
import { z } from 'zod'
import { hashPassword } from '../src/server/password'
import { databasePath, databaseUrl, prepareDatabase } from './lib/database.mjs'
import { getEnvValue, setEnvValues } from './lib/envFile'
import { ask, closePrompt, fail } from './lib/prompt'

const MIN_LENGTH = 8
const MAX_LENGTH = 128

console.error(`Akun admin untuk database ${databasePath()}`)
const email = (await ask('Email: ')).trim().toLowerCase()
if (!z.email().safeParse(email).success) fail('Email tidak valid. Belum ada yang diubah.')
const password = await ask('Password (ketikan tidak terlihat): ', true)
if (password.length < MIN_LENGTH || password.length > MAX_LENGTH) fail(`Password harus ${MIN_LENGTH}-${MAX_LENGTH} karakter. Belum ada yang diubah.`)
if (await ask('Ulangi password: ', true) !== password) fail('Kedua password tidak sama. Belum ada yang diubah.')
closePrompt()

const id = crypto.randomUUID()
await prepareDatabase()
const client = createClient({ url: databaseUrl() })
await client.batch([
  'DELETE FROM session',
  'DELETE FROM account',
  'DELETE FROM user',
  { sql: "INSERT INTO user (id, name, email, email_verified) VALUES (?, 'Admin', ?, 1)", args: [id, email] },
  { sql: "INSERT INTO account (id, account_id, provider_id, user_id, password) VALUES (?, ?, 'credential', ?, ?)", args: [crypto.randomUUID(), id, id, await hashPassword(password)] },
], 'write')
client.close()

// Di server rahasianya sudah ada di variabel lingkungan, jadi .env hanya diisi di komputer sendiri.
const needsSecret = !process.env.BETTER_AUTH_SECRET && !getEnvValue('BETTER_AUTH_SECRET')
if (needsSecret) setEnvValues({ BETTER_AUTH_SECRET: Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('hex') })
console.log(`Akun admin tersimpan.${needsSecret ? ' Jalankan ulang `npm run dev`, lalu' : ' Silakan'} masuk di /admin.`)
