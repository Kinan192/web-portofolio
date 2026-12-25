import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import app from '@/server/api/app'

export const prerender = false

export const ALL: APIRoute = ({ request, locals }) => app.fetch(request, env, locals.cfContext)
