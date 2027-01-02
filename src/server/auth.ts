import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'
import { env } from 'cloudflare:workers'
import { getDb } from './db/client'
import * as schema from './db/auth-schema'
import { hashPassword, verifyPassword } from './password'

const DEV = import.meta.env.DEV
const siteHost = env.SITE_URL.replace(/^https?:\/\//, '').replace(/\/.*$/, '')

const createAuth = () => betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: { allowedHosts: DEV ? ['localhost:*', '127.0.0.1:*'] : [siteHost] },
  database: drizzleAdapter(getDb(), { provider: 'sqlite', schema }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    password: { hash: hashPassword, verify: verifyPassword },
  },
  // Login berlaku 7 hari, lalu harus masuk lagi.
  session: { expiresIn: 7 * 24 * 60 * 60, disableSessionRefresh: true },
  // Maksimal 5 percobaan login per 15 menit per IP. Tidak aktif di lokal.
  rateLimit: {
    enabled: !DEV,
    storage: 'database',
    customRules: { '/sign-in/email': { window: 15 * 60, max: 5 } },
  },
  advanced: {
    useSecureCookies: !DEV,
    defaultCookieAttributes: { sameSite: 'strict' },
    ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] },
  },
  telemetry: { enabled: false },
})

let instance: ReturnType<typeof createAuth> | undefined

/**
 * Login admin (architecture.md §7). Akunnya dibuat dengan `npm run admin:create`, bukan lewat situs.
 * Tanpa secret, Better Auth di Workers diam-diam memakai secret bawaan yang diketahui umum, jadi ditolak di sini.
 */
export function getAuth() {
  if (!env.BETTER_AUTH_SECRET) throw new Error('BETTER_AUTH_SECRET belum diatur. Lihat README.md.')
  return instance ??= createAuth()
}
