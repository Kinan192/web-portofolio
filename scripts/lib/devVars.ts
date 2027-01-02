// Membaca dan mengisi .dev.vars (rahasia untuk pengembangan lokal, tidak masuk repo).
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../..', import.meta.url))
const file = join(root, '.dev.vars')

const read = () => {
  if (!existsSync(file)) copyFileSync(join(root, '.dev.vars.example'), file)
  return readFileSync(file, 'utf8')
}

export const getDevVar = (name: string) =>
  new RegExp(`^${name}=(.*)$`, 'm').exec(read())?.[1]?.trim().replace(/^"|"$/g, '') ?? ''

/** Mengganti nilai yang sudah ada atau menambah baris baru; baris lain tidak disentuh. */
export function setDevVars(values: Record<string, string>) {
  let text = read()
  for (const [name, value] of Object.entries(values)) {
    const line = new RegExp(`^${name}=.*$`, 'm')
    text = line.test(text) ? text.replace(line, () => `${name}=${value}`) : `${text.trimEnd()}\n${name}=${value}\n`
  }
  writeFileSync(file, text)
}
