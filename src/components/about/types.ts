import type { ImageView } from '@/server/cloudinary'

export type TimelineItem = { label: string; title: string; place: string; description: string | null; details: string | null; tags: string[] }
export type Skill = { name: string; detail: string | null }
export type AboutStats = { projects: number; credentials: number; technologies: number }

export type AboutProfile = {
  name: string
  role: string
  shortName: string
  headline: string
  description: string
  cvUrl: string | null
  isAvailable: boolean
  location: string | null
  photo: ImageView | null
}
