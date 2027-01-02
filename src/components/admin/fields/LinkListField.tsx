import { useRef, useState } from 'react'
import { LINK_TYPES } from '@/lib/constants'
import { FieldError, Icon } from '../ui'
import { moveItem } from '../useRows'
import { extractYouTubeId, isYouTubeUrl, youTubeThumbnail } from '@/lib/youtube'

export type LinkItem = { key: string; type: (typeof LINK_TYPES)[number]; label: string; url: string }

const TYPE_LABELS: Record<LinkItem['type'], string> = {
  repo: 'Kode sumber',
  demo: 'Demo',
  video: 'Video',
  paper: 'Paper',
  slides: 'Slides',
  other: 'Lainnya',
}
const DEFAULT_LABELS: Record<LinkItem['type'], string> = {
  repo: 'Source code',
  demo: 'Live demo',
  video: 'Video presentasi',
  paper: 'Paper',
  slides: 'Slide',
  other: 'Tautan',
}

export const newLinkKey = () => Math.random().toString(36).slice(2)

/** Baris berulang: drag handle · tipe · label · URL · hapus. Video YouTube menampilkan thumbnail. */
export default function LinkListField({ value, onChange, errors }: {
  value: LinkItem[]
  onChange: (value: LinkItem[]) => void
  /** Error per field dengan kunci `links.<index>.<field>`. */
  errors: Record<string, string>
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const handles = useRef<(HTMLButtonElement | null)[]>([])

  const update = (index: number, patch: Partial<LinkItem>) => onChange(value.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  const changeType = (index: number, type: LinkItem['type'], patch: Partial<LinkItem> = {}) => {
    const link = value[index]!
    update(index, { ...patch, type, label: !link.label || link.label === DEFAULT_LABELS[link.type] ? DEFAULT_LABELS[type] : link.label })
  }
  /** Alamat YouTube otomatis menjadi tipe Video. */
  const changeUrl = (index: number, url: string) =>
    extractYouTubeId(url) && !extractYouTubeId(value[index]!.url) ? changeType(index, 'video', { url }) : update(index, { url })
  const move = (from: number, to: number, focus = false) => {
    if (to < 0 || to >= value.length || from === to) return
    onChange(moveItem(value, from, to))
    if (focus) requestAnimationFrame(() => handles.current[to]?.focus())
  }

  return (
    <div className="field">
      <span className="field-label">Tautan</span>
      {value.length === 0 && <p className="field-help">Repo, demo, video YouTube, atau paper.</p>}
      <div className="link-rows">
        {value.map((link, index) => {
          const youtubeId = link.type === 'video' && isYouTubeUrl(link.url) ? extractYouTubeId(link.url) : null
          const error = (field: string) => errors[`links.${index}.${field}`]
          return (
            <div className="link-row" key={link.key}
              onDragOver={event => event.preventDefault()}
              onDrop={event => { event.preventDefault(); if (dragIndex !== null) move(dragIndex, index); setDragIndex(null) }}>
              <button
                ref={element => { handles.current[index] = element }}
                type="button" className="drag-handle" draggable title="Seret untuk mengubah urutan"
                onDragStart={() => setDragIndex(index)}
                onDragEnd={() => setDragIndex(null)}
                onKeyDown={event => {
                  if (event.key === 'ArrowUp') { event.preventDefault(); move(index, index - 1, true) }
                  if (event.key === 'ArrowDown') { event.preventDefault(); move(index, index + 1, true) }
                }}
                aria-label={`Ubah urutan tautan ${index + 1}. Tekan panah atas/bawah untuk memindahkan.`}
              ><Icon name="grip" /></button>
              <div className="field">
                <label className="sr-only" htmlFor={`link-type-${link.key}`}>Tipe tautan {index + 1}</label>
                <select id={`link-type-${link.key}`} value={link.type} onChange={event => changeType(index, event.target.value as LinkItem['type'])}>
                  {LINK_TYPES.map(type => <option key={type} value={type}>{TYPE_LABELS[type]}</option>)}
                </select>
              </div>
              <div className={`field${error('label') ? ' has-error' : ''}`}>
                <label className="sr-only" htmlFor={`link-label-${link.key}`}>Label tautan {index + 1}</label>
                <input id={`link-label-${link.key}`} value={link.label} placeholder="Label" onChange={event => update(index, { label: event.target.value })}
                  aria-invalid={error('label') ? true : undefined} aria-describedby={error('label') ? `link-label-error-${link.key}` : undefined} />
                <FieldError id={`link-label-error-${link.key}`} message={error('label')} />
              </div>
              <div className={`field${error('url') ? ' has-error' : ''}`}>
                <label className="sr-only" htmlFor={`link-url-${link.key}`}>URL tautan {index + 1}</label>
                <input id={`link-url-${link.key}`} type="url" value={link.url} placeholder="https://" onChange={event => changeUrl(index, event.target.value)}
                  aria-invalid={error('url') ? true : undefined} aria-describedby={error('url') ? `link-url-error-${link.key}` : undefined} />
                <FieldError id={`link-url-error-${link.key}`} message={error('url')} />
              </div>
              <button type="button" className="icon-button" aria-label={`Hapus tautan ${index + 1}`} onClick={() => onChange(value.filter((_, i) => i !== index))}><Icon name="trash" size={16} /></button>
              {link.type === 'video' && isYouTubeUrl(link.url) && (
                <div className="link-row-preview">
                  {youtubeId
                    ? <><img src={youTubeThumbnail(youtubeId)} alt="" /><span>Video ini bisa diputar langsung di halaman proyek.</span></>
                    : <span className="field-error">ID video YouTube tidak ditemukan di URL ini.</span>}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <button type="button" className="button secondary is-start"
        onClick={() => onChange([...value, { key: newLinkKey(), type: 'repo', label: DEFAULT_LABELS.repo, url: '' }])}>
        <Icon name="plus" size={16} />Tambah tautan
      </button>
    </div>
  )
}
