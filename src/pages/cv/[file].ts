import type { APIRoute } from 'astro'
import { getDb } from '@/server/db/client'
import { profile } from '@/server/db/schema'
import { cvVersion, readCv } from '@/server/cv'
import { fileName } from '@/lib/format'

export const prerender = false

/** Selalu CV yang sedang dipakai, jadi tautan yang sudah telanjur dibagikan ikut terbaru. */
export const GET: APIRoute = async () => {
  const [owner] = await getDb().select({ cvUrl: profile.cvUrl }).from(profile).limit(1)
  const version = cvVersion(owner?.cvUrl)
  const file = version && await readCv(version)
  if (!file) return new Response('CV belum tersedia.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })
  return new Response(new Uint8Array(file), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${fileName(owner!.cvUrl)}"`,
      // CV lama tidak boleh tertinggal di cache browser atau Cloudflare.
      'Cache-Control': 'private, no-store',
    },
  })
}
