const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/
const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com']

/** Apakah URL berasal dari YouTube (youtube.com / youtu.be). */
export function isYouTubeUrl(value: string) {
  try {
    const { hostname } = new URL(value)
    return hostname === 'youtu.be' || YOUTUBE_HOSTS.includes(hostname)
  } catch {
    return false
  }
}

/** Mengekstrak ID video 11 karakter dari URL YouTube. Mengembalikan null bila gagal. */
export function extractYouTubeId(value: string): string | null {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return null
  }
  let id: string | null = null
  if (url.hostname === 'youtu.be') {
    id = url.pathname.split('/')[1] ?? null
  } else if (YOUTUBE_HOSTS.includes(url.hostname)) {
    const [first, second] = url.pathname.split('/').filter(Boolean)
    if (first === 'watch') id = url.searchParams.get('v')
    else if (['embed', 'shorts', 'live', 'v'].includes(first ?? '')) id = second ?? null
  }
  return id && YOUTUBE_ID.test(id) ? id : null
}

/** Sampul HD. Tidak dimiliki semua video: YouTube lalu mengirim gambar abu-abu selebar 120 px. */
export const youTubeCover = (id: string) => `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`
export const youTubeThumbnail = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
export const youTubeEmbed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`
