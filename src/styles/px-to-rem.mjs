// @ts-check
// Ukuran di CSS ditulis dalam px untuk skala 100%, lalu diubah menjadi rem saat build.
// Jadi skala seluruh situs dan dashboard cukup diatur dari satu angka: `html { font-size }` di base.css.

const ROOT = 16
/** Garis tipis tetap tajam, jadi tidak ikut mengecil. */
const HAIRLINE = 2
/** Teks sampai ukuran ini mengecil lebih sedikit daripada tata letak, dan tidak pernah di bawah 12px. */
const SMALL_TEXT = 20
const SMALL_TEXT_RATIO = 0.875
const MIN_TEXT = 12

const round = (/** @type {number} */ value) => Number(value.toFixed(4))

/** @type {(prop: string, value: string) => string} */
export function convert(prop, value) {
  const isText = prop === 'font-size' || prop === 'font' || prop.startsWith('--text-')
  return value.replace(/url\([^)]*\)|(-?\d*\.?\d+)px\b/g, (match, digits) => {
    if (digits === undefined) return match
    const px = Number(digits)
    if (Math.abs(px) <= HAIRLINE) return match
    const rem = `${round(px / ROOT)}rem`
    if (!isText || px > SMALL_TEXT) return rem
    return `max(${rem}, ${Math.min(px, Math.max(MIN_TEXT, round(px * SMALL_TEXT_RATIO)))}px)`
  })
}

/** @returns {import('postcss').Plugin} */
export default function pxToRem() {
  return {
    postcssPlugin: 'px-to-rem',
    Once(root) {
      root.walkDecls(decl => {
        // Nilai awal @property tidak boleh memakai rem.
        if (decl.parent?.type === 'atrule' && /** @type {any} */ (decl.parent).name === 'property') return
        if (decl.value.includes('px')) decl.value = convert(decl.prop, decl.value)
      })
    },
  }
}
