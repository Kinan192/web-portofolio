import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { ProjectCardView } from '@/server/queries/public'
import ProjectPreview from './ProjectPreview'
import Arrow from '@/components/ui/Arrow'

const SWIPE_THRESHOLD = 50

export default function WorkGallery({ projects }: { projects: ProjectCardView[] }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [dragX, setDragX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef<{ x: number; y: number; id: number } | null>(null)
  const moved = useRef(false)
  const activeProject = projects[activeIndex]
  const count = projects.length

  useEffect(() => {
    if (paused || dragging || count < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      if (!document.hidden) setActiveIndex(index => (index + 1) % count)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [paused, dragging, count])

  const go = (delta: number) => setActiveIndex(index => (index + delta + count) % count)

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || count < 2) return
    dragStart.current = { x: event.clientX, y: event.clientY, id: event.pointerId }
    moved.current = false
    setPaused(true)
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
    if (dragging) {
      if (!cancelled && Math.abs(dragX) > SWIPE_THRESHOLD) go(dragX < 0 ? 1 : -1)
      setDragging(false)
      setDragX(0)
    }
    if (event.pointerType !== 'mouse') setPaused(false)
  }

  return (
    <section className="projects-section" id="projects" aria-labelledby="work-gallery-title">
      <div className="container">
        <div className="gallery-heading">
          <div>
            <p className="gallery-eyebrow">SELECTED WORK</p>
            <h2 id="work-gallery-title">Work Gallery</h2>
            <p className="gallery-description">Eksplorasi proyek data, machine learning, dan produk digital, termasuk konsep yang sedang dikembangkan.</p>
          </div>
          <a className="gallery-all" href="/projects">View All Projects <Arrow dir="up-right" /></a>
        </div>

        {activeProject && <>
          <div className="gallery-carousel" aria-label="Galeri proyek" aria-roledescription="carousel"
            onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
            onFocusCapture={() => setPaused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false) }}
            onKeyDown={event => {
              if (event.key === 'ArrowRight') { event.preventDefault(); go(1) }
              if (event.key === 'ArrowLeft') { event.preventDefault(); go(-1) }
            }}>
            <div className={`gallery-stage${dragging ? ' is-dragging' : ''}`}
              onPointerDown={onPointerDown} onPointerMove={onPointerMove}
              onPointerUp={event => endDrag(event)} onPointerCancel={event => endDrag(event, true)}>
              <div className="gallery-track" style={{ transform: `translate3d(${dragX * 0.85}px, 0, 0)` }}>
                {projects.map((project, index) => {
                  const forward = (index - activeIndex + count) % count
                  const offset = forward <= Math.floor(count / 2) ? forward : forward - count
                  const side = offset === 0 ? 'active' : offset === 1 ? 'next' : offset === -1 ? 'previous' : offset === 2 ? 'far-next' : offset === -2 ? 'far-previous' : 'hidden'
                  const isActive = offset === 0
                  // Semua kartu memakai elemen <a> yang sama supaya transisi CSS tidak terputus saat
                  // slide berganti. Kartu tengah membuka detail; kartu samping dibawa ke tengah.
                  return (
                    <a
                      key={project.slug}
                      className={`gallery-slide is-${side}`}
                      href={`/projects/${project.slug}`}
                      draggable={false}
                      tabIndex={side === 'hidden' ? -1 : 0}
                      aria-hidden={side === 'hidden' ? true : undefined}
                      aria-label={isActive ? `${project.title}: lihat detail proyek` : `Tampilkan proyek ${project.title}`}
                      onClick={event => {
                        if (moved.current) { event.preventDefault(); moved.current = false; return }
                        if (!isActive) { event.preventDefault(); setActiveIndex(index) }
                      }}
                    >
                      <span className="gallery-slide-top"><span>{project.category}</span><span className="gallery-slide-cta" aria-hidden="true">Lihat detail <Arrow dir="right" /></span></span>
                      <span className="gallery-slide-title">{project.title}</span>
                      <ProjectPreview kind={project.previewKind} image={project.thumbnail} />
                      <span className="gallery-slide-footer">{project.technologies.slice(0, 2).join(' / ')}</span>
                    </a>
                  )
                })}
              </div>
            </div>
          </div>

          <p className="gallery-detail" aria-live="polite">{activeProject.problem}</p>
        </>}
      </div>
    </section>
  )
}
