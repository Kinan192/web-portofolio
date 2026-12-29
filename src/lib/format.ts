// Helper format teks kecil yang dipakai beberapa komponen.

/** 1 → "01" (nomor urut di Toolkit, timeline, dsb). */
export const pad2 = (value: number) => String(value).padStart(2, '0')

/** "Rizki Ananda" → "RA" (pengganti foto). */
export const initials = (name: string) => name.split(/\s+/).map(word => word[0] ?? '').join('').slice(0, 2).toUpperCase()

/** "/files/cv.pdf" → "cv.pdf" (atribut download). */
export const fileName = (path: string | null | undefined) => path?.split('/').pop()
