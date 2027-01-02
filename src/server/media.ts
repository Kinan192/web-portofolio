import { inArray } from 'drizzle-orm'
import { getDb } from './db/client'
import { credentials, media, profile, projectMedia, projects } from './db/schema'
import { destroyAsset } from './cloudinary'

/** Dari daftar id, mana yang masih dipakai profil, sertifikat, thumbnail, atau galeri proyek. */
export async function mediaInUse(ids: number[]) {
  if (!ids.length) return new Set<number>()
  const db = getDb()
  const [owners, thumbnails, galleries, certificates] = await db.batch([
    db.select({ photo: profile.photoMediaId, about: profile.aboutPhotoMediaId }).from(profile),
    db.select({ id: projects.thumbnailMediaId }).from(projects).where(inArray(projects.thumbnailMediaId, ids)),
    db.select({ id: projectMedia.mediaId }).from(projectMedia).where(inArray(projectMedia.mediaId, ids)),
    db.select({ id: credentials.imageMediaId }).from(credentials).where(inArray(credentials.imageMediaId, ids)),
  ])
  const used = [...owners.flatMap(row => [row.photo, row.about]), ...thumbnails.map(row => row.id), ...galleries.map(row => row.id), ...certificates.map(row => row.id)]
  return new Set(used.filter((id): id is number => id !== null))
}

/**
 * Menghapus gambar yang baru saja dilepas dari proyek, sertifikat, atau profil, kecuali masih dipakai di tempat lain.
 * Dipanggil setelah data tersimpan. Bila Cloudinary gagal, barisnya dibiarkan supaya tidak ada aset yang hilang jejak.
 */
export async function removeUnusedMedia(ids: (number | null)[]) {
  const candidates = [...new Set(ids.filter((id): id is number => id !== null))]
  const used = await mediaInUse(candidates)
  const unused = candidates.filter(id => !used.has(id))
  if (!unused.length) return
  const db = getDb()
  const rows = await db.select({ id: media.id, publicId: media.publicId }).from(media).where(inArray(media.id, unused))
  const results = await Promise.allSettled(rows.map(row => destroyAsset(row.publicId)))
  const removed = rows.filter((row, index) => {
    const result = results[index]!
    if (result.status === 'rejected') console.error(`Gambar ${row.publicId} belum terhapus`, result.reason)
    return result.status === 'fulfilled'
  }).map(row => row.id)
  if (removed.length) await db.delete(media).where(inArray(media.id, removed))
}
