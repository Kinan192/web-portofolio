import { useState } from 'react'
import type { AdminProjectRow } from '@/server/queries/admin'
import { GALLERY_LIMIT } from '@/lib/constants'
import { dateMonthYear } from '@/lib/format'
import { api } from '../api'
import { ConfirmDialog, EmptyState, Icon, RowMenu, StatusBadge, timeAgo, ToolStack, type MenuItem } from '../ui'
import { orderItems, useRows } from '../useRows'
import DataTable, { type Column } from './DataTable'
import { CategoryFilter, countStatuses, TableToolbar } from './TableToolbar'
import { useListView, type ListView } from './useListView'

const ENDPOINT = '/api/admin/projects'

/** Tabel proyek dengan urutan yang sama seperti di situs: cari, saring, seret, unggulan, tayangkan, hapus. */
export default function ProjectsTable({ initialProjects, initialView }: { initialProjects: AdminProjectRow[]; initialView?: ListView }) {
  const { rows: projects, change, reorder, remove } = useRows(initialProjects, ENDPOINT)
  const list = useListView(projects, { initial: initialView, searchText: project => `${project.title} ${project.category ?? ''}`, categoryOf: project => project.category })
  const { shown: rows, filtered } = list
  const [pendingDelete, setPendingDelete] = useState<AdminProjectRow | null>(null)
  const [deleting, setDeleting] = useState(false)

  const featured = projects.filter(project => project.isFeatured && project.status === 'published')
  // Beranda hanya memuat beberapa proyek unggulan teratas.
  const onLanding = new Set(featured.slice(0, GALLERY_LIMIT).map(project => project.id))

  const patch = (project: AdminProjectRow, data: Partial<Pick<AdminProjectRow, 'status' | 'isFeatured'>>, message: string) =>
    change(project, data, () => api(`${ENDPOINT}/${project.id}`, { method: 'PATCH', body: data }), message)

  async function confirmDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    await remove(pendingDelete, `"${pendingDelete.title}" dihapus`)
    setDeleting(false)
    setPendingDelete(null)
  }

  const columns: Column<AdminProjectRow>[] = [
    {
      key: 'title',
      label: 'Proyek',
      className: 'cell-title',
      render: project => (
        <a className="cell-item" href={`/admin/projects/${project.id}`}>
          <span className="cell-thumb">{project.thumbnail ? <img src={project.thumbnail} alt="" loading="lazy" /> : <Icon name="project" />}</span>
          <span><strong>{project.title}</strong><small>{project.category ?? 'Tanpa kategori'}</small></span>
        </a>
      ),
    },
    { key: 'tools', label: 'Teknologi', render: project => <ToolStack tools={project.tools} /> },
    { key: 'date', label: 'Dibuat', className: 'cell-muted cell-date', render: project => dateMonthYear(project.publishedAt) ?? '—' },
    { key: 'status', label: 'Status', render: project => <StatusBadge status={project.status} /> },
    {
      key: 'featured',
      label: 'Unggulan',
      render: project => (
        <button type="button" className={`icon-button star-button${project.isFeatured && !onLanding.has(project.id) ? ' is-waiting' : ''}`} aria-pressed={project.isFeatured}
          onClick={() => patch(project, { isFeatured: !project.isFeatured }, project.isFeatured ? 'Dilepas dari unggulan' : 'Dijadikan unggulan')}
          title={!project.isFeatured ? 'Jadikan unggulan' : onLanding.has(project.id) ? 'Tampil di beranda' : 'Unggulan, tetapi belum tampil di beranda'}
          aria-label={`Unggulan: ${project.title}`}>
          <Icon name="star" />
        </button>
      ),
    },
    { key: 'updated', label: 'Diubah', className: 'cell-muted', render: project => <span suppressHydrationWarning>{timeAgo(project.updatedAt)}</span> },
  ]

  const actions = (project: AdminProjectRow, index: number) => {
    const items: MenuItem[] = [
      { label: 'Ubah', icon: 'edit', href: `/admin/projects/${project.id}` },
      project.status === 'published'
        ? { label: 'Lihat di situs', icon: 'external', href: `/projects/${project.slug}` }
        : { label: 'Pratinjau', icon: 'eye', href: `/admin/projects/${project.id}/preview` },
      project.status === 'published'
        ? { label: 'Jadikan draf', icon: 'edit', onSelect: () => patch(project, { status: 'draft' }, `"${project.title}" disembunyikan dari situs`) }
        : { label: 'Tayangkan', icon: 'check', onSelect: () => patch(project, { status: 'published' }, `"${project.title}" sudah tayang`) },
      ...(filtered ? [] : orderItems(rows, index, reorder)),
      { label: 'Hapus', icon: 'trash', danger: true, onSelect: () => setPendingDelete(project) },
    ]
    return <RowMenu label={project.title} items={items} />
  }

  const addButton = <a className="button primary" href="/admin/projects/new"><Icon name="plus" size={16} />Tambah proyek</a>
  if (!projects.length) return <EmptyState message="Belum ada proyek." action={addButton} />

  return (
    <>
      <TableToolbar query={list.query} onQuery={list.setQuery} placeholder="Cari proyek" status={list.status} onStatus={list.setStatus} statusCounts={countStatuses(projects)}>{addButton}</TableToolbar>
      <CategoryFilter categories={list.categories} value={list.category} onChange={list.setCategory} />
      {rows.length
        ? <DataTable caption="Daftar proyek" rows={rows} page={list.page} onPage={list.setPage} noun="proyek" columns={columns} rowLabel={project => project.title} actions={actions} onReorder={filtered ? undefined : reorder} />
        : <EmptyState message="Tidak ada proyek yang cocok." action={<button type="button" className="button secondary" onClick={list.reset}>Tampilkan semua</button>} />}
      {featured.length > GALLERY_LIMIT && <p className="table-hint">Ada {featured.length} proyek unggulan. Beranda menampilkan {GALLERY_LIMIT} teratas menurut urutan di tabel ini.</p>}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Hapus proyek?"
        message={pendingDelete ? `"${pendingDelete.title}" beserta gambarnya akan dihapus permanen. Kalau hanya ingin menyembunyikannya, pilih Jadikan draf.` : ''}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  )
}
