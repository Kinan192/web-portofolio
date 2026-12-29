import { useMemo, useState } from 'react'
import type { AdminProjectRow } from '@/server/queries/admin'
import { api, errorMessage, toast } from '../api'
import DataTable, { type Column } from './DataTable'
import { STATUS, type Status } from '@/lib/constants'
import { ConfirmDialog, EmptyState, formatDate, STATUS_LABELS, StatusBadge } from '../ui'

type Props = { initialProjects: AdminProjectRow[] }
type Filter = 'all' | Status

/** Tabel proyek: cari, filter status, ubah urutan, toggle featured, hapus (PRD §4). */
export default function ProjectsTable({ initialProjects }: Props) {
  const [projects, setProjects] = useState(initialProjects)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [reordering, setReordering] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<{ project: AdminProjectRow; images: number } | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Daftar admin diurutkan menurut updated_at DESC; mode "Ubah urutan" memakai sort_order publik.
  const rows = useMemo(() => {
    if (reordering) return [...projects].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
    const needle = query.trim().toLowerCase()
    return [...projects]
      .filter(project => filter === 'all' || project.status === filter)
      .filter(project => !needle || project.title.toLowerCase().includes(needle) || project.slug.includes(needle))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
  }, [projects, query, filter, reordering])

  async function saveOrder(next: AdminProjectRow[]) {
    const previous = projects
    const ordered = next.map((project, sortOrder) => ({ ...project, sortOrder }))
    setProjects(ordered)
    try {
      await api('/api/admin/projects/reorder', { method: 'PATCH', body: ordered.map(({ id, sortOrder }) => ({ id, sortOrder })) })
      toast('Urutan proyek disimpan')
    } catch (error) {
      setProjects(previous)
      toast(errorMessage(error), 'error')
    }
  }

  async function toggleFeatured(project: AdminProjectRow) {
    const isFeatured = !project.isFeatured
    setProjects(current => current.map(item => item.id === project.id ? { ...item, isFeatured } : item))
    try {
      await api(`/api/admin/projects/${project.id}`, { method: 'PATCH', body: { isFeatured } })
      toast(isFeatured ? `"${project.title}" tampil di Work Gallery` : `"${project.title}" dilepas dari Work Gallery`)
    } catch (error) {
      setProjects(current => current.map(item => item.id === project.id ? { ...item, isFeatured: !isFeatured } : item))
      toast(errorMessage(error), 'error')
    }
  }

  async function askDelete(project: AdminProjectRow) {
    try {
      const detail = await api<{ thumbnail: unknown; media: unknown[] }>(`/api/admin/projects/${project.id}`)
      setPendingDelete({ project, images: detail.media.length + (detail.thumbnail ? 1 : 0) })
    } catch (error) {
      toast(errorMessage(error), 'error')
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await api(`/api/admin/projects/${pendingDelete.project.id}`, { method: 'DELETE' })
      setProjects(current => current.filter(item => item.id !== pendingDelete.project.id))
      toast(`"${pendingDelete.project.title}" dihapus`)
      setPendingDelete(null)
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setDeleting(false)
    }
  }

  const columns: Column<AdminProjectRow>[] = [
    {
      key: 'title',
      label: 'Judul',
      className: 'cell-title',
      render: project => <><strong><a href={`/admin/projects/${project.id}`}>{project.title}</a></strong><small>/projects/{project.slug}</small></>,
    },
    { key: 'status', label: 'Status', render: project => <StatusBadge status={project.status} /> },
    {
      key: 'featured',
      label: 'Featured',
      render: project => (
        <button type="button" className="icon-button" aria-pressed={project.isFeatured} onClick={() => toggleFeatured(project)}
          aria-label={project.isFeatured ? `Lepas "${project.title}" dari Work Gallery` : `Tampilkan "${project.title}" di Work Gallery`}>
          {project.isFeatured ? '★' : '☆'}
        </button>
      ),
    },
    { key: 'updated', label: 'Diubah', className: 'cell-muted', render: project => formatDate(project.updatedAt) },
    {
      key: 'actions',
      label: 'Aksi',
      className: 'cell-actions',
      render: project => <>
        <a className="button secondary small" href={`/admin/projects/${project.id}`}>Ubah</a>
        <button type="button" className="button ghost small" onClick={() => askDelete(project)}>Hapus</button>
      </>,
    },
  ]

  if (!projects.length) {
    return <EmptyState message="Belum ada proyek. Tambah proyek pertama" action={<a className="button primary" href="/admin/projects/new">Tambah proyek</a>} />
  }

  return (
    <>
      <div className="table-toolbar">
        {!reordering && <>
          <div className="field">
            <label className="sr-only" htmlFor="project-search">Cari proyek</label>
            <input id="project-search" type="search" placeholder="Cari judul atau slug…" value={query} onChange={event => setQuery(event.target.value)} />
          </div>
          <div className="field compact">
            <label className="sr-only" htmlFor="project-filter">Filter status</label>
            <select id="project-filter" value={filter} onChange={event => setFilter(event.target.value as Filter)}>
              <option value="all">Semua status</option>
              {STATUS.map(status => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
            </select>
          </div>
        </>}
        <button type="button" className="button secondary" onClick={() => setReordering(value => !value)} aria-pressed={reordering}>
          {reordering ? 'Selesai mengatur urutan' : 'Ubah urutan'}
        </button>
      </div>
      {rows.length
        ? <DataTable caption="Daftar proyek" rows={rows} columns={columns} rowLabel={project => project.title} onReorder={reordering ? saveOrder : undefined} />
        : <p className="table-hint">Tidak ada proyek yang cocok.</p>}
      {reordering && <p className="table-hint">Seret handle ⠿ atau fokuskan lalu tekan panah atas/bawah. Urutan ini dipakai di Work Gallery dan /projects.</p>}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Hapus proyek?"
        message={pendingDelete ? `"${pendingDelete.project.title}"${pendingDelete.images ? ` dan ${pendingDelete.images} gambarnya` : ''} akan dihapus permanen.` : ''}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  )
}
