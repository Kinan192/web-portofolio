// Pencarian logo lewat Iconify, yang menggabungkan banyak koleksi logo (termasuk Devicon). Dipakai browser dan server.

/** Koleksi logo berwarna, dari yang paling diutamakan. */
const COLLECTIONS = ['devicon', 'logos', 'skill-icons', 'thesvg-color', 'vscode-icons', 'material-icon-theme']
/** Kata yang tidak membedakan produk: "Microsoft Excel" dan "file-type-excel" sama-sama Excel. */
const FILLER = /\b(microsoft|apache|file|type|icon|light|dark)\b/g

const core = (text: string) => text.toLowerCase().replace(/[-_]/g, ' ').replace(FILLER, '').replace(/[^a-z0-9+#]/g, '')
const iconName = (id: string) => id.slice(id.indexOf(':') + 1)

/** Peringkat kecil = lebih dulu: nama yang persis, lalu urutan koleksi, lalu versi ikon (bukan logo bertulisan). */
function rank(id: string, wanted: string) {
  const name = iconName(id)
  return (core(name) === wanted ? 0 : 100) + COLLECTIONS.indexOf(id.split(':')[0]!) * 2 + (id.startsWith('logos:') && !name.endsWith('-icon') ? 1 : 0)
}

/** Daftar logo yang cocok, misalnya `logos:tableau-icon`. Yang paling sesuai di depan. */
export async function searchIcons(query: string, signal?: AbortSignal) {
  const words = query.replace(/[^\p{L}\p{N}+#.]+/gu, ' ').trim()
  if (!words) return []
  const response = await fetch(`https://api.iconify.design/search?${new URLSearchParams({ query: words, limit: '48', prefixes: COLLECTIONS.join(',') })}`, { signal })
  if (!response.ok) throw new Error(String(response.status))
  const { icons } = await response.json() as { icons: string[] }
  const wanted = core(query)
  return icons.filter(id => !/wordmark/.test(id)).sort((a, b) => rank(a, wanted) - rank(b, wanted))
}

/** Logo yang namanya persis sama; null bila tidak ada atau layanan tidak terjangkau. */
export async function findIcon(name: string) {
  const wanted = core(name)
  if (!wanted) return null
  const icons = await searchIcons(name, AbortSignal.timeout(2500)).catch(() => [])
  return icons.find(id => core(iconName(id)) === wanted) ?? null
}
