import { defineMiddleware } from 'astro:middleware'
import { getAuth } from '@/server/auth'
import { isCacheablePublicPath, NO_STORE, PUBLIC_CACHE_CONTROL, readCache, writeCache } from '@/server/cache'

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
}

function withHeaders(response: Response, headers: Record<string, string>) {
  // Respons dari Cache API memiliki header immutable, jadi salin bila perlu.
  let result = response
  try {
    for (const [key, value] of Object.entries(headers)) result.headers.set(key, value)
  } catch {
    result = new Response(response.body, response)
    for (const [key, value] of Object.entries(headers)) result.headers.set(key, value)
  }
  return result
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url
  const isAdminPage = pathname === '/admin' || pathname.startsWith('/admin/')
  const isAdminApi = pathname === '/api/admin' || pathname.startsWith('/api/admin/')
  const isLoginPage = pathname === '/admin/login' || pathname === '/admin/login/'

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
    return withHeaders(await next(), { ...SECURITY_HEADERS, 'Cache-Control': NO_STORE })
  }

  if (pathname.startsWith('/api/')) {
    return withHeaders(await next(), { ...SECURITY_HEADERS, 'Cache-Control': NO_STORE })
  }

  // Halaman publik: cache edge (Cache API) dengan s-maxage 10 menit.
  const cacheable = context.request.method === 'GET' && isCacheablePublicPath(pathname) && !import.meta.env.DEV
  if (cacheable) {
    const cached = await readCache(context.url)
    if (cached) return cached
  }

  const response = await next()
  if (!cacheable || response.status !== 200) return withHeaders(response, SECURITY_HEADERS)

  const result = withHeaders(response, { ...SECURITY_HEADERS, 'Cache-Control': PUBLIC_CACHE_CONTROL })
  const copy = result.clone()
  const store = writeCache(context.url, copy)
  const cfContext = (context.locals as { cfContext?: ExecutionContext }).cfContext
  if (cfContext) cfContext.waitUntil(store)
  else await store
  return result
})
