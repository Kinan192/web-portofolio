import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import type { ProjectCardView } from '@/server/queries/public'
import ProjectPreview from './ProjectPreview'
import Arrow from '@/components/ui/Arrow'

const SWIPE_THRESHOLD = 50

/** Carousel proyek unggulan: satu gambar besar di tengah, tetangganya kecil di samping, teks di bawah. */
export default function WorkGallery({ projects }: { projects: ProjectCardView[] }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [dragX, setDragX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef<{ x: number; y: number; id: number } | null>(null)
  const moved = useRef(false)
  const count = projects.length
  const active = projects[activeIndex]

  const go = (delta: number) => setActiveIndex(index => (index + delta + count) % count)

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    moved.current = false
    if (event.button !== 0 || count < 2) return
    dragStart.current = { x: event.clientX, y: event.clientY, id: event.pointerId }
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = dragStart.current
    if (!start || start.id !== event.pointerId) return
    const dx = event.clientX - start.x
    if (!dragging) {
      // Mulai drag hanya bila geraknya cukup jelas dan lebih horizontal daripada vertikal.
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(event.clientY - start.y)) return
      try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* pointer sudah dilepas */ }
      setDragging(true)
    }
    moved.current = true
    setDragX(dx)
  }

  function endDrag(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const start = dragStart.current
    if (!start || start.id !== event.pointerId) return
    dragStart.current = null
    if (!dragging) return
    const dx = event.clientX - start.x
    if (!cancelled && Math.abs(dx) > SWIPE_THRESHOLD) go(dx < 0 ? 1 : -1)
    setDragging(false)
    setDragX(0)
    // Klik bawaan browser menyusul tepat setelah pointerup; sesudah itu slide bisa diaktifkan lagi.
    window.setTimeout(() => { moved.current = false })
  }

  function onSlideClick(event: MouseEvent, index: number) {
    if (moved.current) {
      event.preventDefault()
      moved.current = false
      return
    }
    // Slide tengah membuka detail; slide samping dibawa ke tengah.
    if (index !== activeIndex) {
      event.preventDefault()
      setActiveIndex(index)
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (count < 2 || (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft')) return
    event.preventDefault()
    go(event.key === 'ArrowRight' ? 1 : -1)
  }

  return (
    <div onKeyDown={onKeyDown}>
      {active && <>
        <div className={`gallery-stage${dragging ? ' is-dragging' : ''}`} role="group" aria-roledescription="carousel" aria-label="Galeri proyek"
          onPointerDown={onPointerDown} onPointerMove={onPointerMove}
          onPointerUp={event => endDrag(event)} onPointerCancel={event => endDrag(event, true)}>
          <div className="gallery-track" style={{ transform: `translate3d(${dragX * 0.85}px, 0, 0)` }}>
            {projects.map((project, index) => {
              const forward = (index - activeIndex + count) % count
              const offset = forward <= Math.floor(count / 2) ? forward : forward - count
              const side = offset === 0 ? 'active' : offset === 1 ? 'next' : offset === -1 ? 'previous' : 'hidden'
              return (
                <a
                  key={project.slug}
                  className={`gallery-slide is-${side}`}
                  href={`/projects/${project.slug}`}
                  draggable={false}
                  tabIndex={side === 'hidden' ? -1 : 0}
                  aria-hidden={side === 'hidden' ? true : undefined}
                  aria-label={side === 'active' ? `${project.title}: lihat detail proyek` : `Tampilkan proyek ${project.title}`}
                  onClick={event => onSlideClick(event, index)}
                >
                  <ProjectPreview kind={project.previewKind} image={project.thumbnail} sizes="(max-width: 760px) 78vw, 640px" />
                </a>
              )
            })}
          </div>
        </div>

        <div className="gallery-caption" aria-live="polite">
          <p className="gallery-category">{[active.category, active.date].filter(Boolean).join(' · ')}</p>
          <h3><a href={`/projects/${active.slug}`}>{active.title}</a></h3>
          <p className="gallery-problem">{active.problem}</p>
          {active.result && <p className="gallery-result"><strong>Hasil utama:</strong> {active.result}</p>}
        </div>

        {count > 1 && (
          <div className="gallery-controls">
            <button type="button" onClick={() => go(-1)} aria-label="Proyek sebelumnya"><Arrow dir="left" /></button>
            <span>{activeIndex + 1} / {count}</span>
            <button type="button" onClick={() => go(1)} aria-label="Proyek berikutnya"><Arrow dir="right" /></button>
          </div>
        )}
      </>}
    </div>
  )
}
