// Halaman depan admin: proyek terbaru, daftar proyek, status tayang, dan hal yang perlu dilengkapi.
import { and, count, eq, isNull } from 'drizzle-orm'
import { GALLERY_LIMIT, STATUS } from '@/lib/constants'
import { toTool } from '@/lib/techIcons'
import { getDb } from '../../db/client'
import { profile, projects, socialLinks, technologies } from '../../db/schema'
import { isUploadReady } from '../../cloudinary'
import { getAdminProjects } from './projects'

export type TodoKind = 'contact' | 'profile' | 'project' | 'technology' | 'image'
export type Todo = { kind: TodoKind; text: string; note: string; href?: string }

const RECENT_LIMIT = 4
const LIST_LIMIT = 6

export async function getDashboard() {
  const db = getDb()
  const live = eq(projects.status, 'published')
  const [projectRows, [profileRows, socialRows, noStoryRows, noIconRows]] = await Promise.all([
    getAdminProjects(),
    db.batch([
      db.select({ photo: profile.photoMediaId, aboutPhoto: profile.aboutPhotoMediaId, cvUrl: profile.cvUrl }).from(profile).limit(1),
      db.select({ platform: socialLinks.platform, label: socialLinks.label, url: socialLinks.url }).from(socialLinks),
      db.select({ total: count() }).from(projects).where(and(live, isNull(projects.caseStudyMd))),
      db.select({ name: technologies.name, devicon: technologies.devicon }).from(technologies).where(eq(technologies.showInMarquee, true)),
    ]),
  ])

  const statuses = STATUS.map(status => ({ status, total: projectRows.filter(row => row.status === status).length }))
  const drafts = statuses.find(row => row.status === 'draft')!.total
  const featured = projectRows.filter(row => row.isFeatured && row.status === 'published').length
  const samples = socialRows.filter(row => /\bexample\.(com|org)\b/.test(row.url)).map(row => row.label)
  const noStory = noStoryRows[0]?.total ?? 0
  const noIcon = noIconRows.filter(row => !toTool(row.name, row.devicon).icon).length
  const owner = profileRows[0]

  const todos: Todo[] = []
  const need = (condition: unknown, todo: Todo) => { if (condition) todos.push(todo) }
  need(samples.length, { kind: 'contact', text: `Ganti ${samples.length} tautan contoh`, note: `${samples.join(', ')}.`, href: '/admin/socials' })
  need(!socialRows.some(row => row.platform === 'email'), { kind: 'contact', text: 'Tambahkan alamat email', note: 'Jadi tulisan terbesar di bagian Contact.', href: '/admin/socials' })
  need(!owner?.photo, { kind: 'profile', text: 'Unggah foto hero', note: 'Tampil di layar pertama.', href: '/admin/profile' })
  need(!owner?.aboutPhoto, { kind: 'profile', text: 'Unggah foto About', note: 'Tampil sebagai potret titik.', href: '/admin/profile' })
  need(!owner?.cvUrl, { kind: 'profile', text: 'Unggah CV', note: 'Tombol Download CV belum muncul.', href: '/admin/profile' })
  need(!featured, { kind: 'project', text: 'Pilih proyek unggulan', note: 'Work Gallery di beranda masih kosong.', href: '/admin/projects' })
  need(featured > GALLERY_LIMIT, { kind: 'project', text: 'Kurangi proyek unggulan', note: `Ada ${featured}, beranda menampilkan ${GALLERY_LIMIT}.`, href: '/admin/projects' })
  need(drafts, { kind: 'project', text: `Selesaikan ${drafts} draf proyek`, note: 'Belum terlihat di situs.', href: '/admin/projects?status=draft' })
  need(noStory, { kind: 'project', text: `Tulis ${noStory} case study`, note: 'Proyeknya sudah tayang tanpa cerita.', href: '/admin/projects?status=published' })
  need(noIcon, { kind: 'technology', text: `Pilih logo ${noIcon} teknologi`, note: 'Tampil di beranda tanpa logo.', href: '/admin/technologies' })
  need(!isUploadReady(), { kind: 'image', text: 'Unggah gambar belum aktif', note: 'Menunggu akun Cloudinary.' })

  return {
    total: projectRows.length,
    statuses,
    todos,
    recent: [...projectRows].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, RECENT_LIMIT),
    projects: projectRows.slice(0, LIST_LIMIT),
  }
}
