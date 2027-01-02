// Mengonversi data lama src/data/*.ts menjadi drizzle/seed.sql (schema.md §7).
// Pakai: npx tsx scripts/seed.ts, lalu
//   npx wrangler d1 execute portofolio-db --local --file drizzle/seed.sql   (atau --remote)
// Seed ditujukan untuk database kosong (sesudah migrasi). Menjalankannya dua kali akan gagal
// karena konflik kunci unik, sehingga data yang sudah diubah dari admin tidak tertimpa.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { credentials } from './legacy-data/credentials'
import { projects } from './legacy-data/projects'
import { site } from './legacy-data/site'
import { skills } from './legacy-data/skills'
import { technologies as marqueeTechnologies } from './legacy-data/technologies'
import { journey } from './legacy-data/timeline'
import { slugify } from '../src/lib/slug'

const scriptsDir = fileURLToPath(new URL('.', import.meta.url))

type Value = string | number | boolean | null | undefined
const sqlValue = (value: Value) => {
  if (value === null || value === undefined) return 'NULL'
  if (typeof value === 'boolean') return value ? '1' : '0'
  if (typeof value === 'number') return String(value)
  return `'${value.replace(/'/g, "''")}'`
}
const lines: string[] = []
const insert = (table: string, row: Record<string, Value>) => {
  const columns = Object.keys(row)
  lines.push(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(column => sqlValue(row[column])).join(', ')});`)
}
const now = Date.now()

// 1. media (hasil scripts/upload-images.ts, bila sudah dijalankan)
type UploadedMedia = { file: string; public_id: string; version: number; format: string; bytes: number; width?: number; height?: number }
const mediaFile = join(scriptsDir, 'media.json')
const uploaded: UploadedMedia[] = existsSync(mediaFile) ? JSON.parse(readFileSync(mediaFile, 'utf8')) : []
const mediaAlt: Record<string, string> = {
  'rizki-hero.webp': `${site.name} memakai jaket biru tua dan kupluk hitam`,
  'rizki-about.webp': `${site.name} memegang papan Puncak Gunung Lawu`,
  'rizki-photo.webp': `${site.name} dalam busana wisuda`,
  'rizki-lawu.webp': `${site.name} di Puncak Gunung Lawu`,
}
const mediaIdByFile = new Map<string, number>()
uploaded.forEach((item, index) => {
  const id = index + 1
  mediaIdByFile.set(item.file, id)
  insert('media', {
    id,
    public_id: item.public_id,
    version: item.version,
    format: item.format,
    bytes: item.bytes,
    width: item.width,
    height: item.height,
    alt: mediaAlt[item.file] ?? null,
    created_at: now,
  })
})
if (!uploaded.length) console.warn('scripts/media.json belum ada: foto profil tidak ditautkan. Jalankan `npx tsx scripts/upload-images.ts` dulu bila ingin menautkannya.')

// 2. profile (singleton) dan social_links
insert('profile', {
  id: 1,
  name: site.name,
  short_name: site.shortName,
  hero_name: site.heroName,
  role: site.role,
  intro: site.intro,
  about_headline: site.about.headline,
  about_description: site.about.description,
  contact_description: site.contact.description,
  response_note: site.contact.responseNote,
  location: 'Indonesia',
  timezone_label: 'WIB / UTC+7',
  is_available: true,
  photo_media_id: mediaIdByFile.get('rizki-hero.webp') ?? null,
  about_photo_media_id: mediaIdByFile.get('rizki-about.webp') ?? null,
  cv_url: '/Muhammad-Rizki-Ananda-CV.pdf',
  seo_title: `${site.name} — Portfolio`,
  seo_description: site.role,
  updated_at: now,
})

const socialMeta = {
  github: { label: 'GitHub', detail: 'Kode & eksperimen' },
  linkedin: { label: 'LinkedIn', detail: 'Profil profesional' },
  email: { label: 'Email', detail: 'Kirim pesan' },
} as const
Object.entries(site.socials).forEach(([platform, url], index) => {
  if (!url) return // Socials yang kosong tidak dibuat barisnya.
  const meta = socialMeta[platform as keyof typeof socialMeta]
  insert('social_links', { platform, label: meta.label, detail: meta.detail, url, show_in_hero: true, show_in_footer: true, sort_order: index })
})

// 3. technologies: marquee lama (show_in_marquee = 1) + teknologi proyek yang belum ada (= 0)
const technologyIdByName = new Map<string, number>()
const addTechnology = (name: string, devicon: string | null, showInMarquee: boolean) => {
  if (technologyIdByName.has(name)) return
  const id = technologyIdByName.size + 1
  technologyIdByName.set(name, id)
  insert('technologies', { id, name, slug: slugify(name), devicon, show_in_marquee: showInMarquee, sort_order: id - 1 })
}
marqueeTechnologies.forEach(({ name, icon }) => addTechnology(name, icon, true))
projects.forEach(project => project.technologies.forEach(name => addTechnology(name, null, false)))

// 4a. categories (dari kategori proyek lama)
const categoryNames = [...new Set(projects.map(project => project.category))]
const categoryIdByName = new Map(categoryNames.map((name, index) => [name, index + 1]))
categoryNames.forEach((name, index) => insert('categories', { id: index + 1, name, slug: slugify(name), sort_order: index }))

// 4b. projects + project_technologies
projects.forEach((project, index) => {
  const id = index + 1
  const isDemo = project.category === 'Demo Project'
  insert('projects', {
    id,
    slug: project.slug,
    title: project.title,
    category_id: categoryIdByName.get(project.category)!,
    problem: project.problem,
    contribution: project.contribution,
    approach: project.approach,
    case_study_md: project.caseStudy?.context ?? null,
    preview_kind: project.preview,
    thumbnail_media_id: null,
    status: isDemo ? 'draft' : 'published',
    is_featured: !isDemo,
    sort_order: index,
    published_at: isDemo ? null : now,
    created_at: now,
    updated_at: now,
  })
  project.technologies.forEach((name, order) => {
    insert('project_technologies', { project_id: id, technology_id: technologyIdByName.get(name)!, sort_order: order })
  })
})

// 5. credentials
credentials.forEach((credential, index) => {
  insert('credentials', {
    slug: credential.slug,
    title: credential.title,
    issuer: credential.issuer,
    issued_year: credential.issuedYear,
    category_id: categoryIdByName.get(credential.category) ?? null,
    credential_url: null,
    summary: credential.details?.summary ?? null,
    skills: JSON.stringify(credential.details?.skills ?? []),
    status: 'published',
    sort_order: index,
    created_at: now,
    updated_at: now,
  })
})

// 6. timeline_entries dan skills
journey.forEach((entry, index) => {
  insert('timeline_entries', { label: entry.label, title: entry.title, place: entry.place, description: entry.description, tags: JSON.stringify(entry.tags), sort_order: index })
})
skills.forEach((skill, index) => {
  insert('skills', { name: skill.name, detail: skill.detail, sort_order: index })
})

const output = join(scriptsDir, '..', 'drizzle', 'seed.sql')
writeFileSync(output, `-- Dibuat oleh scripts/seed.ts. Jangan diedit manual.\n${lines.join('\n')}\n`)
console.log(`${lines.length} baris ditulis ke drizzle/seed.sql`)
