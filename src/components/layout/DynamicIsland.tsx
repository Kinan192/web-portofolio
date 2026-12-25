import { useEffect, useState } from 'react'
import ThemeToggle from '@/components/ui/ThemeToggle'

const links = [
  ['home', 'Home'],
  ['projects', 'Work Gallery'],
  ['about', 'About'],
  ['contact', 'Contact'],
] as const

type Props = { shortName: string; onLanding?: boolean }

export default function DynamicIsland({ shortName, onLanding = true }: Props) {
  const [active, setActive] = useState<string | null>(onLanding ? 'home' : null)
  const [expanded, setExpanded] = useState(false)
  const href = (id: string) => (onLanding ? `#${id}` : `/#${id}`)

  useEffect(() => {
    const updateExpanded = () => setExpanded(window.scrollY > 80)
    updateExpanded()
    window.addEventListener('scroll', updateExpanded, { passive: true })
    if (!onLanding) return () => window.removeEventListener('scroll', updateExpanded)

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActive(entry.target.id)
      })
    }, { rootMargin: '-20% 0px -55% 0px' })
    links.forEach(([id]) => {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    })

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', updateExpanded)
    }
  }, [onLanding])

  return (
    <header className={`showcase-nav${expanded ? ' is-expanded' : ''}`}>
      <nav aria-label="Navigasi utama">
        <a className="showcase-brand" href={href('home')} onClick={() => setActive('home')}>{shortName}</a>
        <div className="showcase-links">
          {links.map(([id, label]) => (
            <a key={id} href={href(id)} onClick={() => setActive(id)} aria-current={active === id ? 'location' : undefined}>{label}</a>
          ))}
        </div>
        <div className="showcase-actions">
          <ThemeToggle />
          <a className="showcase-contact" href={href('contact')} onClick={() => setActive('contact')} aria-label="Hire Me: lihat bagian kontak">Hire Me <span aria-hidden="true">↗</span></a>
        </div>
      </nav>
    </header>
  )
}
