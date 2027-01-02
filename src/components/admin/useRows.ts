import { useState } from 'react'
import { api, errorMessage, toast } from './api'
import type { MenuItem } from './ui'

export type OrderedRow = { id: number; sortOrder: number }

/** Memindahkan satu item dalam daftar. */
export function moveItem<T>(items: T[], from: number, to: number) {
  const next = [...items]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item!)
  return next
}

/** Pilihan urutan di menu baris. `index` dihitung dari daftar lengkap, jadi baris bisa pindah ke halaman lain. */
export const orderItems = <T,>(rows: T[], index: number, reorder: (rows: T[]) => void): MenuItem[] => [
  { label: 'Ke paling atas', icon: 'top', disabled: index === 0, onSelect: () => reorder(moveItem(rows, index, 0)) },
  { label: 'Naikkan', icon: 'up', disabled: index === 0, onSelect: () => reorder(moveItem(rows, index, index - 1)) },
  { label: 'Turunkan', icon: 'down', disabled: index === rows.length - 1, onSelect: () => reorder(moveItem(rows, index, index + 1)) },
]

/** Baris tabel admin. Perubahan langsung terlihat, lalu dikembalikan bila server menolak. */
export function useRows<T extends OrderedRow>(initial: T[], endpoint: string) {
  const [rows, setRows] = useState(initial)

  async function optimistic(next: T[], request: () => Promise<unknown>, message: string) {
    const previous = rows
    setRows(next)
    try {
      await request()
      toast(message)
      return true
    } catch (error) {
      setRows(previous)
      toast(errorMessage(error), 'error')
      return false
    }
  }

  const merge = (id: number, patch: Partial<T>) => rows.map(row => (row.id === id ? { ...row, ...patch } : row))

  return {
    rows,
    /** Baris baru di paling bawah, atau pembaruan baris yang sudah ada. */
    put: (row: T) => setRows(rows.some(item => item.id === row.id) ? merge(row.id, row) : [...rows, row]),
    change: (row: T, patch: Partial<T>, request: () => Promise<unknown>, message: string) => optimistic(merge(row.id, patch), request, message),
    reorder: (next: T[]) => {
      const ordered = next.map((row, sortOrder) => ({ ...row, sortOrder }))
      return optimistic(ordered, () => api(`${endpoint}/reorder`, { method: 'PATCH', body: ordered.map(({ id, sortOrder }) => ({ id, sortOrder })) }), 'Urutan disimpan')
    },
    remove: (row: T, message: string) => optimistic(rows.filter(item => item.id !== row.id), () => api(`${endpoint}/${row.id}`, { method: 'DELETE' }), message),
  }
}
