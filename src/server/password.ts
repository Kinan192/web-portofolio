// Hash password PBKDF2-SHA256 lewat Web Crypto: `pbkdf2_sha256$<iterasi>$<salt base64>$<hash base64>`.
// Dipakai sebagai pengganti scrypt bawaan Better Auth yang terlalu berat untuk batas CPU Workers paket gratis.
// Dipakai juga oleh scripts/create-admin.ts, jadi jangan mengimpor modul khusus Cloudflare di sini.
const ITERATIONS = 100_000

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
const fromBase64 = (value: string) => Uint8Array.from(atob(value), char => char.charCodeAt(0))

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256))
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return `pbkdf2_sha256$${ITERATIONS}$${toBase64(salt)}$${toBase64(await derive(password, salt, ITERATIONS))}`
}

export async function verifyPassword({ hash, password }: { hash: string; password: string }) {
  const [scheme, iterations, salt, expectedText] = hash.split('$')
  if (scheme !== 'pbkdf2_sha256' || !iterations || !salt || !expectedText) return false
  const expected = fromBase64(expectedText)
  const actual = await derive(password, fromBase64(salt), Number(iterations))
  if (actual.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < actual.length; i++) diff |= actual[i]! ^ expected[i]!
  return diff === 0
}
