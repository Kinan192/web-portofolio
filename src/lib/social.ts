// Helper tautan sosial: dipakai hero, Contact, dan footer supaya perilakunya sama.

/** Email jadi mailto:, platform lain memakai URL apa adanya. */
export const socialHref = (platform: string, url: string) => (platform === 'email' ? `mailto:${url}` : url)

/** Tombol Hire Me: email baru dengan subjek yang sudah terisi. */
export const hireHref = (email: string, name: string) => `mailto:${email}?subject=${encodeURIComponent(`Tawaran kerja untuk ${name}`)}`

/** Tautan ke luar situs dibuka di tab baru (email tidak). */
export const isExternalSocial = (platform: string) => platform !== 'email'

/** Teks yang mudah dibaca: alamat email, nomor WhatsApp, atau URL tanpa https:// dan www. */
export function socialHandle(platform: string, url: string) {
  if (platform === 'email') return url
  if (platform === 'whatsapp') {
    const number = url.match(/wa\.me\/(\d+)/)?.[1]
    if (number) return `+${number}`
  }
  return url.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '')
}
