// Pertanyaan di terminal untuk skrip pengaturan. Isian rahasia tidak ditampilkan dan tidak masuk riwayat terminal.
import { createInterface } from 'node:readline'
import { Writable } from 'node:stream'

let hidden = false
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stderr.write(chunk)
    done()
  },
})
const input = createInterface({ input: process.stdin, output, terminal: Boolean(process.stdin.isTTY) })
input.on('SIGINT', () => { console.log('\nDibatalkan.'); process.exit(1) })
const lines = input[Symbol.asyncIterator]()

export async function ask(question: string, secret = false) {
  input.setPrompt(question)
  hidden = false
  input.prompt()
  hidden = secret
  const { value } = await lines.next()
  hidden = false
  if (secret) process.stderr.write('\n')
  return String(value ?? '')
}

export const closePrompt = () => input.close()

export function fail(message: string): never {
  console.error(message)
  process.exit(1)
}
