import { useEffect, useState, type RefObject } from 'react'
import { glassMap, glassShift, supportsGlass } from './glass'

type Glass = { id: string; map: string; width: number; height: number; shift: number }

/** Di layar sempit navbar hampir pekat (navigation.css), jadi biasnya tidak terlihat dan tidak perlu dihitung. */
const NARROW = '(max-width: 760px)'

/** Filter kaca untuk elemen `target`; ukurannya mengikuti elemen itu. */
export default function GlassFilter({ target }: { target: RefObject<HTMLElement | null> }) {
  const [glass, setGlass] = useState<Glass | null>(null)

  useEffect(() => {
    const element = target.current
    if (!element || !supportsGlass()) return
    let version = 0
    let timer = 0
    const narrow = window.matchMedia(NARROW)
    const update = () => {
      if (narrow.matches) return
      const width = element.offsetWidth
      const height = element.offsetHeight
      if (width && height) setGlass({ id: `nav-glass-${++version}`, map: glassMap(width, height), width, height, shift: glassShift() })
    }
    update()
    // Dihitung ulang setelah navbar selesai mengembang, bukan di setiap frame.
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer)
      timer = window.setTimeout(update, 60)
    })
    observer.observe(element)
    return () => { observer.disconnect(); window.clearTimeout(timer) }
  }, [target])

  useEffect(() => {
    // Id baru tiap ukuran: Chromium tidak menggambar ulang backdrop-filter bila isi filternya saja yang berubah.
    if (glass) target.current?.style.setProperty('--glass', `url(#${glass.id})`)
  }, [glass, target])

  if (!glass) return null
  return (
    <svg className="glass-filter" aria-hidden="true">
      <filter id={glass.id} x="0" y="0" width={glass.width} height={glass.height} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feImage href={glass.map} x="0" y="0" width={glass.width} height={glass.height} preserveAspectRatio="none" result="map" />
        {/* Cukup satu pembiasan: filter ini dihitung ulang di setiap frame saat halaman digulir. */}
        <feDisplacementMap in="SourceGraphic" in2="map" scale={glass.shift} xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  )
}
