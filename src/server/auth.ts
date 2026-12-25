import { env } from 'cloudflare:workers'
import { and, eq, gt, lt } from 'drizzle-orm'
import type { Db } from './db/client'
import { loginAttempts, sessions } from './db/schema'

/** Login sendiri (architecture.md §7b). */
export const SESSION_COOKIE = 'admin_session'
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000
const LOGIN_WINDOW_MS = 15 * 60 * 1000
const MAX_FAILED_ATTEMPTS = 5

const encoder = new TextEncoder()
const fromBase64 = (value: string) => Uint8Array.from(atob(value), char => char.charCodeAt(0))
const toHex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('')
const toBase64Url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

function timingSafeEqual(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!
  return diff === 0
}

/**
 * Memverifikasi password terhadap secret ADMIN_PASSWORD_HASH.
 * Format: `pbkdf2_sha256$<iterasi>$<salt base64>$<hash base64>` (dibuat oleh scripts/hash-password.ts).
 */
export async function verifyPassword(password: string, stored: string | undefined) {
  const [scheme, iterations, salt, hash] = stored?.split('$') ?? []
  if (scheme !== 'pbkdf2_sha256' || !iterations || !salt || !hash) return false
  const expected = fromBase64(hash)
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations: Number(iterations) },
    key,
    expected.length * 8,
  )
  return timingSafeEqual(new Uint8Array(bits), expected)
}

/** ID sesi di database = HMAC-SHA-256 dari token cookie (kunci SESSION_SECRET), bukan token aslinya. */
async function hashToken(token: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return toHex(await crypto.subtle.sign('HMAC', key, encoder.encode(token)))
}

export async function createSession(db: Db) {
  const token = toBase64Url(crypto.getRandomValues(new Uint8Array(32)))
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS)
  await db.batch([
    db.delete(sessions).where(lt(sessions.expiresAt, new Date())),
    db.insert(sessions).values({ id: await hashToken(token), expiresAt }),
  ])
  return { token, expiresAt }
}

export async function isValidSession(db: Db, token: string | undefined) {
  if (!token || !env.SESSION_SECRET) return false
  const [row] = await db.select({ id: sessions.id }).from(sessions)
    .where(and(eq(sessions.id, await hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1)
  return Boolean(row)
}

export async function deleteSession(db: Db, token: string | undefined) {
  if (!token || !env.SESSION_SECRET) return
  await db.delete(sessions).where(eq(sessions.id, await hashToken(token)))
}

/** Maksimal 5 percobaan gagal per 15 menit per IP. */
export async function isRateLimited(db: Db, ip: string) {
  const since = new Date(Date.now() - LOGIN_WINDOW_MS)
  const rows = await db.select({ id: loginAttempts.id }).from(loginAttempts)
    .where(and(eq(loginAttempts.ip, ip), eq(loginAttempts.success, false), gt(loginAttempts.createdAt, since)))
    .limit(MAX_FAILED_ATTEMPTS)
  return rows.length >= MAX_FAILED_ATTEMPTS
}

export async function recordLoginAttempt(db: Db, ip: string, success: boolean) {
  await db.batch([
    db.delete(loginAttempts).where(lt(loginAttempts.createdAt, new Date(Date.now() - LOGIN_WINDOW_MS))),
    db.insert(loginAttempts).values({ ip, success }),
  ])
}
