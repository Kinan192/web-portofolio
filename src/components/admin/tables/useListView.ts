import { useEffect, useRef, useState } from 'react'
import { STATUS, type Status } from '@/lib/constants'

/** Baris per halaman di tabel dashboard. */
export const ROWS_PER_PAGE = 10
/** Nilai saringan untuk baris tanpa kategori. */
export const NO_CATEGORY = '-'

export type StatusFilter = 'all' | Status
/** Saringan dan halaman tabel, disimpan di URL supaya tidak hilang setelah membuka sebuah baris lalu kembali. */
export type ListView = { status: StatusFilter; category: string; page: number }

export const parseListView = (params: URLSearchParams): ListView => ({
  status: (STATUS as readonly string[]).includes(params.get('status') ?? '') ? params.get('status') as Status : 'all',
  category: params.get('kategori') ?? '',
  page: Math.max(1, Math.trunc(Number(params.get('hal'))) || 1),
})

function writeUrl({ status, category, page }: ListView) {
  const params = new URLSearchParams(window.location.search)
  const set = (name: string, value: string) => (value ? params.set(name, value) : params.delete(name))
  set('status', status === 'all' ? '' : status)
  set('kategori', category)
  set('hal', page > 1 ? String(page) : '')
  const search = params.toString()
  window.history.replaceState(window.history.state, '', window.location.pathname + (search ? `?${search}` : ''))
}

/** Cari, saring status dan kategori, lalu bagi per halaman. Dipakai semua tabel dashboard. */
export function useListView<T extends { id: number }>(rows: T[], { initial, searchText, categoryOf }: {
  initial?: ListView
  searchText: (row: T) => string
  /** Bila diisi, kategori bisa disaring. */
  categoryOf?: (row: T) => string | null
}) {
  const [query, setQueryValue] = useState('')
  const [view, setView] = useState<ListView>(initial ?? { status: 'all', category: '', page: 1 })
  const { status, category } = view
  const needle = query.trim().toLowerCase()
  const filtered = Boolean(needle) || status !== 'all' || category !== ''
  const categoryKey = (row: T) => categoryOf?.(row) || NO_CATEGORY
  const shown = rows.filter(row => (status === 'all' || (row as { status?: unknown }).status === status)
    && (!category || categoryKey(row) === category)
    && (!needle || searchText(row).toLowerCase().includes(needle)))
  const pageCount = Math.max(1, Math.ceil(shown.length / ROWS_PER_PAGE))
  const page = Math.min(view.page, pageCount)

  useEffect(() => writeUrl({ status, category, page }), [status, category, page])

  // Baris baru masuk di paling bawah, jadi halaman terakhir dibuka supaya langsung terlihat.
  const previousCount = useRef(rows.length)
  useEffect(() => {
    if (rows.length > previousCount.current) setView(current => ({ ...current, page: pageCount }))
    previousCount.current = rows.length
  }, [rows.length, pageCount])

  const categories = new Map<string, number>()
  if (categoryOf) for (const row of rows) categories.set(categoryKey(row), (categories.get(categoryKey(row)) ?? 0) + 1)

  return {
    shown, filtered, page, query, status, category,
    setQuery: (value: string) => { setQueryValue(value); setView({ ...view, page: 1 }) },
    setStatus: (value: StatusFilter) => setView({ ...view, status: value, page: 1 }),
    setCategory: (value: string) => setView({ ...view, category: value, page: 1 }),
    setPage: (value: number) => setView({ ...view, page: value }),
    reset: () => { setQueryValue(''); setView({ status: 'all', category: '', page: 1 }) },
    /** Kategori yang dipakai beserta jumlahnya; yang tanpa kategori di paling akhir. */
    categories: [...categories].map(([name, count]) => ({ name, count }))
      .sort((a, b) => Number(a.name === NO_CATEGORY) - Number(b.name === NO_CATEGORY) || a.name.localeCompare(b.name, 'id')),
  }
}
