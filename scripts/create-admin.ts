// Membuat akun admin Better Auth, atau mengganti email/password-nya (akun lama diganti, semua perangkat keluar).
// Lokal   : npm run admin:create
// Produksi: npm run admin:create -- --remote
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { z } from 'zod'
import { hashPassword } from '../src/server/password'
import { getDevVar, root, setDevVars } from './lib/devVars'
import { ask, closePrompt, fail } from './lib/prompt'

const MIN_LENGTH = 8
const MAX_LENGTH = 128
const remote = process.argv.includes('--remote')

console.error(`Akun admin untuk database ${remote ? 'PRODUKSI' : 'lokal'}.`)
const email = (await ask('Email: ')).trim().toLowerCase()
if (!z.email().safeParse(email).success) fail('Email tidak valid. Belum ada yang diubah.')
const password = await ask('Password (ketikan tidak terlihat): ', true)
if (password.length < MIN_LENGTH || password.length > MAX_LENGTH) fail(`Password harus ${MIN_LENGTH}-${MAX_LENGTH} karakter. Belum ada yang diubah.`)
if (await ask('Ulangi password: ', true) !== password) fail('Kedua password tidak sama. Belum ada yang diubah.')
closePrompt()

const quote = (value: string) => `'${value.replaceAll("'", "''")}'`
const id = quote(crypto.randomUUID())
const statements = [
  'DELETE FROM session;',
  'DELETE FROM account;',
  'DELETE FROM user;',
  `INSERT INTO user (id, name, email, email_verified) VALUES (${id}, 'Admin', ${quote(email)}, 1);`,
  `INSERT INTO account (id, account_id, provider_id, user_id, password) VALUES (${quote(crypto.randomUUID())}, ${id}, 'credential', ${id}, ${quote(await hashPassword(password))});`,
]

// SQL ditulis ke folder sementara sistem (bukan ke repo) dan langsung dihapus.
const folder = mkdtempSync(join(tmpdir(), 'admin-'))
try {
  const file = join(folder, 'admin.sql')
  writeFileSync(file, statements.join('\n'))
  const wrangler = join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js')
  execFileSync(process.execPath, [wrangler, 'd1', 'execute', 'portofolio-db', remote ? '--remote' : '--local', '--yes', '--file', file], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] })
} catch (error) {
  const detail = String((error as { stderr?: Buffer }).stderr ?? '') || String((error as { stdout?: Buffer }).stdout ?? '')
  console.error(detail)
  fail('Akun gagal disimpan. Pastikan migrasi database sudah dijalankan.')
} finally {
  rmSync(folder, { recursive: true, force: true })
}

if (remote) {
  console.log('Akun admin produksi tersimpan.')
} else {
  const secretAdded = !getDevVar('BETTER_AUTH_SECRET')
  if (secretAdded) setDevVars({ BETTER_AUTH_SECRET: Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('hex') })
  console.log(`Akun admin lokal tersimpan.${secretAdded ? ' Jalankan ulang `npm run dev`,' : ' Silakan'} masuk di http://localhost:4321/admin`)
}
