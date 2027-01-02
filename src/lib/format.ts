// Helper format teks kecil yang dipakai beberapa komponen.

/** "/files/cv.pdf" → "cv.pdf" (atribut download). */
export const fileName = (path: string | null | undefined) => path?.split('/').pop()
