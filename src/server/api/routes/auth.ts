import { Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { env } from 'cloudflare:workers'
import { loginSchema } from '@/lib/validation'
import { getDb } from '../../db/client'
import { createSession, deleteSession, isRateLimited, recordLoginAttempt, SESSION_COOKIE, verifyPassword } from '../../auth'
import { ApiError, validate } from '../helpers'

const app = new Hono()

app.post('/login', async c => {
  const { password } = await validate(c, loginSchema)
  const db = getDb()
  const ip = c.req.header('cf-connecting-ip') ?? 'local'
  if (await isRateLimited(db, ip)) {
    throw new ApiError(429, 'Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.')
  }
  if (!env.ADMIN_PASSWORD_HASH || !env.SESSION_SECRET) {
    throw new ApiError(500, 'Secret ADMIN_PASSWORD_HASH atau SESSION_SECRET belum diatur.')
  }
  const success = await verifyPassword(password, env.ADMIN_PASSWORD_HASH)
  await recordLoginAttempt(db, ip, success)
  if (!success) throw new ApiError(401, 'Password salah.', { password: 'Password salah.' })

  const { token, expiresAt } = await createSession(db)
  setCookie(c, SESSION_COOKIE, token, { httpOnly: true, secure: true, sameSite: 'Strict', path: '/', expires: expiresAt })
  return c.json({ ok: true })
})

app.post('/logout', async c => {
  await deleteSession(getDb(), getCookie(c, SESSION_COOKIE))
  deleteCookie(c, SESSION_COOKIE, { path: '/', secure: true })
  return c.json({ ok: true })
})

export default app
