import { sql } from 'drizzle-orm'
import { LINK_TYPES, PLATFORMS, PREVIEW_KINDS, STATUS } from '../../lib/constants'
import { sqliteTable, text, integer, primaryKey, index } from 'drizzle-orm/sqlite-core'

const timestamps = {
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().default(sql`(unixepoch() * 1000)`),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull().default(sql`(unixepoch() * 1000)`),
}
const sortOrder = integer('sort_order').notNull().default(0)

export { LINK_TYPES, PLATFORMS, PREVIEW_KINDS, STATUS } from '../../lib/constants'

export const media = sqliteTable('media', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  publicId: text('public_id').notNull().unique(),
  version: integer('version').notNull(),
  format: text('format').notNull(),
  bytes: integer('bytes').notNull(),
  width: integer('width'),
  height: integer('height'),
  alt: text('alt'),
  createdAt: timestamps.createdAt,
})

export const profile = sqliteTable('profile', {
  id: integer('id').primaryKey().default(1),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  heroName: text('hero_name').notNull(),
  role: text('role').notNull(),
  intro: text('intro').notNull(),
  aboutHeadline: text('about_headline').notNull(),
  aboutDescription: text('about_description').notNull(),
  contactDescription: text('contact_description').notNull(),
  responseNote: text('response_note'),
  location: text('location'),
  timezoneLabel: text('timezone_label'),
  isAvailable: integer('is_available', { mode: 'boolean' }).notNull().default(true),
  photoMediaId: integer('photo_media_id').references(() => media.id, { onDelete: 'set null' }),
  aboutPhotoMediaId: integer('about_photo_media_id').references(() => media.id, { onDelete: 'set null' }),
  cvUrl: text('cv_url').default('/Muhammad-Rizki-Ananda-CV.pdf'),
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
  updatedAt: timestamps.updatedAt,
})

export const socialLinks = sqliteTable('social_links', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  platform: text('platform', { enum: PLATFORMS }).notNull().unique(),
  label: text('label').notNull(),
  detail: text('detail'),
  url: text('url').notNull(),
  showInHero: integer('show_in_hero', { mode: 'boolean' }).notNull().default(true),
  showInFooter: integer('show_in_footer', { mode: 'boolean' }).notNull().default(true),
  sortOrder,
})

export const technologies = sqliteTable('technologies', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  devicon: text('devicon'),
  showInMarquee: integer('show_in_marquee', { mode: 'boolean' }).notNull().default(false),
  sortOrder,
})

// Kategori umum, dipakai bersama oleh proyek dan sertifikat (foreign key `category_id`).
export const categories = sqliteTable('categories', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  sortOrder,
})

export const projects = sqliteTable('projects', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  // Wajib di form/API; nullable di database supaya kategori bisa dihapus (set null).
  categoryId: integer('category_id').references(() => categories.id, { onDelete: 'set null' }),
  problem: text('problem').notNull(),
  contribution: text('contribution'),
  approach: text('approach'),
  /** Satu hasil nyata, tampil di Work Gallery. Kosong = tidak ditampilkan. */
  result: text('result'),
  caseStudyMd: text('case_study_md'),
  previewKind: text('preview_kind', { enum: PREVIEW_KINDS }).notNull().default('forecast'),
  thumbnailMediaId: integer('thumbnail_media_id').references(() => media.id, { onDelete: 'set null' }),
  status: text('status', { enum: STATUS }).notNull().default('draft'),
  isFeatured: integer('is_featured', { mode: 'boolean' }).notNull().default(false),
  sortOrder,
  publishedAt: integer('published_at', { mode: 'timestamp_ms' }),
  ...timestamps,
}, t => [index('projects_listing_idx').on(t.status, t.isFeatured, t.sortOrder)])

export const projectTechnologies = sqliteTable('project_technologies', {
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  technologyId: integer('technology_id').notNull().references(() => technologies.id, { onDelete: 'cascade' }),
  sortOrder,
}, t => [primaryKey({ columns: [t.projectId, t.technologyId] })])

export const projectLinks = sqliteTable('project_links', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  type: text('type', { enum: LINK_TYPES }).notNull(),
  label: text('label').notNull(),
  url: text('url').notNull(),
  youtubeId: text('youtube_id'),
  sortOrder,
}, t => [index('project_links_project_idx').on(t.projectId)])

export const projectMedia = sqliteTable('project_media', {
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  mediaId: integer('media_id').notNull().references(() => media.id, { onDelete: 'cascade' }),
  caption: text('caption'),
  sortOrder,
}, t => [primaryKey({ columns: [t.projectId, t.mediaId] })])

export const credentials = sqliteTable('credentials', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  issuer: text('issuer').notNull(),
  // Kategori umum (opsional), tabel yang sama dengan proyek.
  categoryId: integer('category_id').references(() => categories.id, { onDelete: 'set null' }),
  issuedYear: integer('issued_year').notNull(),
  credentialUrl: text('credential_url'),
  summary: text('summary'),
  skills: text('skills', { mode: 'json' }).$type<string[]>().notNull().default(sql`'[]'`),
  status: text('status', { enum: STATUS }).notNull().default('published'),
  sortOrder,
  ...timestamps,
})

export const timelineEntries = sqliteTable('timeline_entries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  label: text('label').notNull(),
  /** Teks bebas, misalnya "Feb 2025 – Mei 2025". */
  period: text('period'),
  title: text('title').notNull(),
  place: text('place').notNull(),
  description: text('description'),
  // Penjelasan lengkap (Markdown) yang tampil di kartu detail saat milestone diklik.
  details: text('details'),
  tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default(sql`'[]'`),
  sortOrder,
})

export const skills = sqliteTable('skills', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  detail: text('detail'),
  sortOrder,
})

// Hanya bila memakai login sendiri (architecture.md §7b)
export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(), // hash SHA-256 dari token cookie
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  createdAt: timestamps.createdAt,
})

export const loginAttempts = sqliteTable('login_attempts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  ip: text('ip').notNull(),
  success: integer('success', { mode: 'boolean' }).notNull(),
  createdAt: timestamps.createdAt,
}, t => [index('login_attempts_ip_idx').on(t.ip, t.createdAt)])

export type Project = typeof projects.$inferSelect
export type NewProject = typeof projects.$inferInsert
export type ProjectLink = typeof projectLinks.$inferSelect
export type Credential = typeof credentials.$inferSelect
export type Category = typeof categories.$inferSelect
