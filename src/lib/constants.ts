// Konstanta domain yang dipakai bersama oleh skema DB, validasi, server, dan komponen (aman untuk browser).

export const STATUS = ['draft', 'published'] as const
export const PREVIEW_KINDS = ['forecast', 'sentiment', 'telemetry', 'image'] as const
export const LINK_TYPES = ['repo', 'demo', 'video', 'paper', 'slides', 'other'] as const
export const PLATFORMS = ['github', 'linkedin', 'email', 'whatsapp', 'telegram', 'instagram', 'facebook', 'x', 'youtube', 'kaggle', 'medium', 'website'] as const

export type Status = (typeof STATUS)[number]
/** Nama status di dashboard. */
export const STATUS_LABELS: Record<Status, string> = { draft: 'Draf', published: 'Tayang' }
export type PreviewKind = (typeof PREVIEW_KINDS)[number]
export type LinkType = (typeof LINK_TYPES)[number]
export type Platform = (typeof PLATFORMS)[number]

/** Upload gambar: JPG/PNG/WebP ≤ 5 MB (DESIGN.md §7, schema.md §5). */
export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024
/** PDF diubah menjadi gambar di browser sebelum diunggah. */
export const PDF_MAX_BYTES = 20 * 1024 * 1024
/** CV disimpan di server sendiri, tidak diubah. */
export const CV_MAX_BYTES = 10 * 1024 * 1024
export const UPLOAD_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const UPLOAD_FORMATS = ['jpg', 'png', 'webp'] as const

/** Jumlah maksimal proyek di carousel Work Gallery. Sisanya tetap ada di /projects. */
export const GALLERY_LIMIT = 6
/** Jumlah item per halaman di /projects dan /certifications. */
export const PAGE_SIZE = 6
/** Jumlah kelompok skill yang tampil di Toolkit; semuanya ada di kartu flip "Semua skill". */
export const TOOLKIT_VISIBLE = 6
/** Jumlah sertifikat terbaru di landing; sisanya di /certifications. */
export const CERTIFICATE_LIMIT = 3
/** Jumlah logo teknologi yang mengitari foto hero. */
export const HERO_LOGO_LIMIT = 8
