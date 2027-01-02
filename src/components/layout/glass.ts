// Efek kaca navbar: latar di belakangnya dibiaskan di tepi kapsul seperti lensa.
// Peta pembiasan digambar di canvas lalu dipakai feDisplacementMap lewat backdrop-filter.
// Hanya Chromium yang mendukung filter SVG di backdrop-filter; browser lain memakai blur biasa.

import { uiScale } from '@/lib/uiScale'

/** Lebar tepi yang membiaskan dan jarak geser maksimum, dalam piksel. */
const BEZEL = 24
const SHIFT = 64
export const glassShift = () => SHIFT * uiScale()

export const supportsGlass = () => /Chrom(e|ium)\//.test(navigator.userAgent) && CSS.supports('backdrop-filter', 'url(#a)')

/** Peta pembiasan kapsul: R = geser horizontal, G = geser vertikal, 128 = tidak bergeser. */
export function glassMap(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')!
  const image = context.createImageData(width, height)
  const radius = height / 2
  const bezel = BEZEL * uiScale()
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // Titik terdekat di sumbu kapsul menentukan arah dan jarak ke tepi.
      const px = x + 0.5
      const py = y + 0.5
      const cx = Math.min(Math.max(px, radius), width - radius)
      const dx = px - cx
      const dy = py - radius
      const length = Math.hypot(dx, dy) || 1
      const edge = Math.max(0, radius - length)
      const bend = edge < bezel ? (1 - edge / bezel) ** 2 : 0
      const index = (y * width + x) * 4
      // Ambil gambar dari arah tengah supaya tidak membaca piksel di luar kapsul.
      image.data[index] = 128 - (dx / length) * bend * 127
      image.data[index + 1] = 128 - (dy / length) * bend * 127
      image.data[index + 2] = 128
      image.data[index + 3] = 255
    }
  }
  context.putImageData(image, 0, 0)
  return canvas.toDataURL()
}
