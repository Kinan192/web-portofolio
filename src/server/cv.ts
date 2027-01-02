// CV disimpan di folder `cv` di samping database, jadi ikut volume yang sama dan tidak hilang saat deploy.
import { access, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { databasePath } from '../../scripts/lib/database.mjs'

const folder = () => join(dirname(databasePath()), 'cv')
const filePath = (version: string) => join(folder(), `${version}.pdf`)

/** "/cv/Nama-CV.pdf?v=123" → "123"; null untuk alamat lain, misalnya tautan luar. */
export const cvVersion = (url: string | null | undefined) => /^\/cv\/[^/?]+\?v=(\d+)$/.exec(url ?? '')?.[1] ?? null

export const isPdf = (bytes: Uint8Array) => new TextDecoder('latin1').decode(bytes.subarray(0, 1024)).includes('%PDF-')

/** Menyimpan CV baru tanpa mengganti yang sedang tampil; baru dipakai setelah alamatnya disimpan di profil. */
export async function storeCv(bytes: Uint8Array, ownerName: string) {
  const version = String(Date.now())
  await mkdir(folder(), { recursive: true })
  await writeFile(filePath(version), bytes)
  const name = ownerName.normalize('NFD').replace(/[^a-zA-Z0-9\s-]/g, '').trim().replace(/[\s-]+/g, '-')
  return `/cv/${name ? `${name}-` : ''}CV.pdf?v=${version}`
}

export const cvExists = (version: string) => access(filePath(version)).then(() => true, () => false)
export const readCv = (version: string) => readFile(filePath(version)).catch(() => null)

/** Menghapus semua CV selain yang dipakai profil. */
export async function removeUnusedCvs(url: string | null) {
  const kept = cvVersion(url)
  const files = await readdir(folder()).catch(() => [])
  await Promise.all(files.filter(file => file !== `${kept}.pdf`).map(file => rm(join(folder(), file), { force: true })))
}
