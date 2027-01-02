import { useEffect, useState, type RefObject } from 'react'
import { glassMap, GLASS_SCALE, supportsGlass } from './glass'

type Glass = { id: string; map: string; width: number; height: number }

/** Merah, hijau, dan biru dibiaskan sedikit berbeda supaya tepinya berpendar seperti kaca. */
const CHANNELS = [
  { name: 'red', scale: 1, matrix: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0' },
  { name: 'green', scale: 0.93, matrix: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0' },
  { name: 'blue', scale: 0.86, matrix: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0' },
]

/** Filter kaca untuk elemen `target`; ukurannya mengikuti elemen itu. */
export default function GlassFilter({ target }: { target: RefObject<HTMLElement | null> }) {
  const [glass, setGlass] = useState<Glass | null>(null)

  useEffect(() => {
    const element = target.current
    if (!element || !supportsGlass()) return
    let version = 0
    let timer = 0
    const update = () => {
      const width = element.offsetWidth
      const height = element.offsetHeight
      if (width && height) setGlass({ id: `nav-glass-${++version}`, map: glassMap(width, height), width, height })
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
        {CHANNELS.map(({ name, scale, matrix }) => [
          <feDisplacementMap key={`${name}-bend`} in="SourceGraphic" in2="map" scale={GLASS_SCALE * scale} xChannelSelector="R" yChannelSelector="G" result={`${name}-bend`} />,
          <feColorMatrix key={name} in={`${name}-bend`} type="matrix" values={matrix} result={name} />,
        ])}
        <feBlend in="red" in2="green" mode="screen" result="red-green" />
        <feBlend in="red-green" in2="blue" mode="screen" />
      </filter>
    </svg>
  )
}
