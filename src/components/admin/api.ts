// Helper fetch untuk island admin. Semua endpoint ada di /api/admin/* (lihat architecture.md §6).

export class ApiFailure extends Error {
  constructor(public status: number, message: string, public fields: Record<string, string> = {}) {
    super(message)
  }
}

export async function api<T = unknown>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const { body } = options
  const response = await fetch(path, {
    method: options.method ?? (body === undefined ? 'GET' : 'POST'),
    headers: body === undefined ? undefined : { 'Content-Type': body instanceof Blob ? body.type : 'application/json' },
    body: body === undefined || body instanceof Blob ? body : JSON.stringify(body),
    credentials: 'same-origin',
  })
  // Tidak dialihkan otomatis, supaya isian form yang belum disimpan tidak hilang.
  if (response.status === 401) throw new ApiFailure(401, 'Sesi login berakhir. Masuk lagi di tab baru, lalu ulangi di sini.')
  const data = await response.json().catch(() => ({})) as { error?: string; fields?: Record<string, string> }
  if (!response.ok) throw new ApiFailure(response.status, data.error ?? 'Permintaan gagal', data.fields ?? {})
  return data as T
}

export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : 'Terjadi kesalahan')

// Toast: island mana pun bisa memanggil toast(); <Toaster /> di AdminShell yang menampilkannya.
export type ToastKind = 'success' | 'error'
const TOAST_EVENT = 'admin-toast'
const PENDING_KEY = 'admin-toast-pending'

export function toast(message: string, kind: ToastKind = 'success') {
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { message, kind } }))
}

/** Toast yang ditampilkan setelah pindah halaman (misalnya sesudah membuat item baru). */
export function toastAfterNavigation(message: string, kind: ToastKind = 'success') {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ message, kind }))
  } catch {
    // sessionStorage bisa tidak tersedia; toast cukup dilewati.
  }
}

export function takePendingToast(): { message: string; kind: ToastKind } | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY)
    sessionStorage.removeItem(PENDING_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export { TOAST_EVENT }
