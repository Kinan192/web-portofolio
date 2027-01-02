import type { media } from '../../db/schema'
import { imageUrl } from '../../cloudinary'

type MediaRow = typeof media.$inferSelect
export type AdminMedia = { id: number; publicId: string; url: string; width: number | null; height: number | null }

export const toAdminMedia = (row: MediaRow): AdminMedia => ({
  id: row.id,
  publicId: row.publicId,
  url: imageUrl(row, 400),
  width: row.width,
  height: row.height,
})
