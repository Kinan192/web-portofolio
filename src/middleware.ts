import { defineMiddleware } from 'astro:middleware'
import { getAuth } from '@/server/auth'
import { env } from '@/server/env'
import { cacheKey, cacheVersion, clearCache, NO_STORE, PUBLIC_CACHE_CONTROL, readCache, writeCache } from '@/server/cache'

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
}

function withHeaders(response: Response, headers: Record<string, string>) {
  for (const [key, value] of Object.entries(headers)) response.headers.set(key, value)
  return response
}

/** Perubahan data hanya diterima dari situs ini sendiri (perlindungan CSRF, di samping cookie SameSite). */
const isForeignWrite = (request: Request) =>
  !import.meta.env.DEV && request.method !== 'GET' && request.method !== 'HEAD' && request.headers.get('origin') !== env.SITE_URL

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url
  const isAdminPage = pathname === '/admin' || pathname.startsWith('/admin/')
  const isAdminApi = pathname === '/api/admin' || pathname.startsWith('/api/admin/')
  const isLoginPage = pathname === '/admin/login' || pathname === '/admin/login/'

  if (isForeignWrite(context.request)) {
    return withHeaders(Response.json({ error: 'Permintaan ditolak' }, { status: 403 }), { ...SECURITY_HEADERS, 'Cache-Control': NO_STORE })
  }

  // Lindungi /admin/* dan /api/admin/* dengan sesi Better Auth (architecture.md §7).
  if (isAdminPage || isAdminApi) {
    const session = await getAuth().api.getSession({ headers: context.request.headers })
    const loggedIn = Boolean(session)
    context.locals.adminEmail = session?.user.email
    if (!loggedIn && !isLoginPage) {
      if (isAdminApi) {
        return withHeaders(Response.json({ error: 'Belum login' }, { status: 401 }), { ...SECURITY_HEADERS, 'Cache-Control': NO_STORE })
      }
      return withHeaders(context.redirect('/admin/login', 302), { ...SECURITY_HEADERS, 'Cache-Control': NO_STORE })
    }
    if (loggedIn && isLoginPage) return context.redirect('/admin', 302)
    const response = await next()
    // Setiap perubahan dari dashboard langsung terlihat di situs.
    if (isAdminApi && context.request.method !== 'GET') clearCache()
    return withHeaders(response, { ...SECURITY_HEADERS, 'Cache-Control': NO_STORE })
  }

  if (pathname.startsWith('/api/')) {
    return withHeaders(await next(), { ...SECURITY_HEADERS, 'Cache-Control': NO_STORE })
  }

  const key = import.meta.env.DEV ? null : cacheKey(context.request, context.url)
  const cached = key && readCache(key)
  if (cached) return cached

  const version = cacheVersion()
  const response = await next()
  if (!key || response.status !== 200) return withHeaders(response, SECURITY_HEADERS)

  const body = await response.text()
  const headers = new Headers(response.headers)
  for (const [name, value] of Object.entries({ ...SECURITY_HEADERS, 'Cache-Control': PUBLIC_CACHE_CONTROL })) headers.set(name, value)
  writeCache(key, body, headers, version)
  return new Response(body, { headers })
})
