import { useState } from 'react'
import { api } from '../api'
import DataTable, { type Column } from '../tables/DataTable'
import { CategoryFilter, countStatuses, TableToolbar } from '../tables/TableToolbar'
import { useListView, type ListView } from '../tables/useListView'
import { capitalize, ConfirmDialog, EmptyState, Icon, RowMenu, type MenuItem } from '../ui'
import { orderItems, useRows } from '../useRows'
import { formatCell } from './cells'
import { RESOURCES, toFormValues, type ResourceKey, type Row } from './config'
import { ResourceSheet } from './ResourceSheet'

/** Kotak cari baru berguna kalau daftarnya tidak muat satu layar. */
const SEARCH_FROM = 8

/** Daftar untuk menu dengan pola yang sama: sertifikat, kategori, pengalaman, skill, teknologi, kontak. */
export default function ResourceManager({ resource, initialRows, initialView, editId }: {
  resource: ResourceKey
  initialRows: Row[]
  initialView?: ListView
  /** Baris yang langsung dibuka, misalnya dari hasil pencarian (`?ubah=3`). */
  editId?: number
}) {
  const config = RESOURCES[resource]
  const { rows, put, change, reorder, remove } = useRows<Row>(initialRows, config.endpoint)
  const [sheet, setSheet] = useState<{ row?: Row } | null>(() => {
    const row = initialRows.find(item => item.id === editId)
    return row ? { row } : null
  })
  const closeSheet = () => {
    setSheet(null)
    // `?ubah=` dari hasil pencarian tidak dibiarkan, supaya panel tidak terbuka lagi saat dimuat ulang.
    const url = new URL(window.location.href)
    if (url.searchParams.has('ubah')) { url.searchParams.delete('ubah'); window.history.replaceState(null, '', url) }
  }
  const [pendingDelete, setPendingDelete] = useState<Row | null>(null)
  const [deleting, setDeleting] = useState(false)

  const nameOf = (row: Row) => String(row[config.columns[0]!.key] ?? `#${row.id}`)
  const hasStatus = config.columns.some(column => column.format === 'status')
  const searchKeys = config.columns.flatMap(column => ('sub' in column && column.sub ? [column.key, column.sub] : [column.key]))
  const list = useListView(rows, {
    initial: initialView,
    searchText: row => searchKeys.map(key => row[key] ?? '').join(' '),
    categoryOf: config.columns.some(column => column.key === 'categoryName') ? row => row.categoryName as string | null : undefined,
  })
  const { shown, filtered } = list

  async function confirmDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    await remove(pendingDelete, `"${nameOf(pendingDelete)}" dihapus`)
    setDeleting(false)
    setPendingDelete(null)
  }

  const toggle = (row: Row, key: string, value: boolean) =>
    change(row, { [key]: value }, () => api(`${config.endpoint}/${row.id}`, { method: 'PUT', body: { ...toFormValues(config, row), [key]: value } }), 'Perubahan disimpan')

  const columns: Column<Row>[] = config.columns.map(column => ({
    key: column.key,
    label: column.label,
    className: column.format === 'title' ? 'cell-title' : column.format === 'text' || column.format === 'usage' ? 'cell-muted' : undefined,
    render: row => formatCell(row, column, {
      open: () => setSheet({ row }),
      href: config.pageHref && `${config.pageHref}/${row.id}`,
      toggle: (key, value) => toggle(row, key, value),
    }),
  }))

  const actions = (row: Row, index: number) => {
    const publicHref = config.publicHref?.(row)
    const items: MenuItem[] = [
      config.pageHref
        ? { label: 'Ubah', icon: 'edit', href: `${config.pageHref}/${row.id}` }
        : { label: 'Ubah', icon: 'edit', onSelect: () => setSheet({ row }) },
      ...(publicHref ? [{ label: 'Lihat di situs', icon: 'external' as const, href: publicHref }] : []),
      ...(filtered ? [] : orderItems(shown, index, reorder)),
      { label: 'Hapus', icon: 'trash', danger: true, onSelect: () => setPendingDelete(row) },
    ]
    return <RowMenu label={nameOf(row)} items={items} />
  }

  const addContent = <><Icon name="plus" size={16} />Tambah {config.singular}</>
  const addButton = config.pageHref
    ? <a className="button primary" href={`${config.pageHref}/new`}>{addContent}</a>
    : <button type="button" className="button primary" onClick={() => setSheet({})}>{addContent}</button>

  return (
    <>
      {rows.length ? (
        <>
          <TableToolbar {...(rows.length > SEARCH_FROM ? { query: list.query, onQuery: list.setQuery, placeholder: `Cari ${config.singular}` } : {})}
            {...(hasStatus ? { status: list.status, onStatus: list.setStatus, statusCounts: countStatuses(rows) } : {})}>{addButton}</TableToolbar>
          <CategoryFilter categories={list.categories} value={list.category} onChange={list.setCategory} />
          {shown.length
            ? <DataTable caption={`Daftar ${config.singular}`} rows={shown} page={list.page} onPage={list.setPage} noun={config.singular} columns={columns} rowLabel={nameOf} actions={actions} onReorder={filtered || rows.length < 2 ? undefined : reorder} />
            : <EmptyState message={`Tidak ada ${config.singular} yang cocok.`} action={<button type="button" className="button secondary" onClick={list.reset}>Tampilkan semua</button>} />}
        </>
      ) : <EmptyState message={`${capitalize(config.singular)} belum ada.`} action={addButton} />}

      {sheet && <ResourceSheet key={sheet.row?.id ?? 'new'} config={config} row={sheet.row} rows={rows} onClose={closeSheet} onSaved={row => { put(row); closeSheet() }} />}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`Hapus ${config.singular}?`}
        message={pendingDelete ? `"${nameOf(pendingDelete)}" akan dihapus permanen. ${config.deleteNote?.(pendingDelete) ?? ''}` : ''}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  )
}
