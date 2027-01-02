// Helper tautan sosial: dipakai hero, Contact, dan footer supaya perilakunya sama.

/** Email jadi mailto:, platform lain memakai URL apa adanya. */
export const socialHref = (platform: string, url: string) => (platform === 'email' ? `mailto:${url}` : url)

/** Tombol Hire Me: email baru dengan subjek yang sudah terisi. */
export const hireHref = (email: string, name: string) => `mailto:${email}?subject=${encodeURIComponent(`Tawaran kerja untuk ${name}`)}`

/** Tautan ke luar situs dibuka di tab baru (email tidak). */
export const isExternalSocial = (platform: string) => platform !== 'email'
