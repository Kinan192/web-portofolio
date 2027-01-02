import { useEffect, useRef, useState } from 'react'
import ThemeToggle from '@/components/ui/ThemeToggle'
import Arrow from '@/components/ui/Arrow'
import { hireHref } from '@/lib/social'
import GlassFilter from './GlassFilter'

const links = [
  ['home', 'Home'],
  ['about', 'About'],
  ['projects', 'Work'],
  ['skills', 'Skills'],
  ['contact', 'Contact'],
] as const

type Section = (typeof links)[number][0]
type Props = {
  shortName: string
  /** Tujuan tombol Hire Me. Tanpa email, tombol menuju bagian kontak. */
  email: string | null
  onLanding?: boolean
  /** Di halaman selain landing: bagian yang disorot (proyek → Work, sertifikat → Skills). */
  currentSection?: Section
}

export default function DynamicIsland({ shortName, email, onLanding = true, currentSection }: Props) {
  const [active, setActive] = useState<string | null>(onLanding ? 'home' : currentSection ?? null)
  const navRef = useRef<HTMLElement>(null)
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
      <GlassFilter target={navRef} />
      <nav ref={navRef} aria-label="Navigasi utama">
        <a className="showcase-brand" href={href('home')} onClick={() => setActive('home')}>{shortName}</a>
        <div className="showcase-links">
          {links.map(([id, label]) => (
            <a key={id} href={href(id)} onClick={() => setActive(id)} aria-current={active === id ? (onLanding ? 'location' : 'true') : undefined}>{label}</a>
          ))}
        </div>
        <div className="showcase-actions">
          <ThemeToggle />
          <a className="showcase-contact" href={email ? hireHref(email, shortName) : href('contact')} aria-label={email ? 'Hire Me: kirim email' : 'Hire Me: lihat bagian kontak'}>Hire Me <Arrow dir="up-right" /></a>
        </div>
      </nav>
    </header>
  )
}
