/** Piksel yang lebih tembus pandang dari ini dianggap kosong (0-255). */
const VISIBLE_ALPHA = 16

/** Membuang ruang kosong transparan di sekeliling foto, supaya orangnya tampil besar di situs. */
export async function trimTransparent(file: File) {
  if (file.type === 'image/jpeg') return file
  try {
    const bitmap = await createImageBitmap(file)
    const { width, height } = bitmap
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d', { willReadFrequently: true })!
    context.drawImage(bitmap, 0, 0)
    bitmap.close()
    const { data } = context.getImageData(0, 0, width, height)
    let left = width, right = -1, top = height, bottom = -1
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3]! <= VISIBLE_ALPHA) continue
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        bottom = y
      }
    }
    const cropWidth = right - left + 1
    const cropHeight = bottom - top + 1
    if (right < 0 || (cropWidth === width && cropHeight === height)) return file

    const output = document.createElement('canvas')
    output.width = cropWidth
    output.height = cropHeight
    output.getContext('2d')!.drawImage(canvas, left, top, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight)
    // Browser tanpa dukungan WebP otomatis menghasilkan PNG; keduanya menyimpan latar transparan.
    const blob = await new Promise<Blob | null>(resolve => output.toBlob(resolve, 'image/webp', 0.92))
    return blob ? new File([blob], file.name.replace(/\.\w+$/, '') + (blob.type === 'image/webp' ? '.webp' : '.png'), { type: blob.type }) : file
  } catch {
    return file
  }
}
