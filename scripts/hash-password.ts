// Membuat nilai secret ADMIN_PASSWORD_HASH (PBKDF2-SHA256, 100.000 iterasi, salt acak).
// Pakai: npx tsx scripts/hash-password.ts '<password>'
export {}

const password = process.argv[2]
if (!password) {
  console.error("Pakai: npx tsx scripts/hash-password.ts '<password>'")
  process.exit(1)
}
const iterations = 100_000
const salt = crypto.getRandomValues(new Uint8Array(16))
const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)
const base64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64')
console.log(`pbkdf2_sha256$${iterations}$${base64(salt)}$${base64(new Uint8Array(bits))}`)
