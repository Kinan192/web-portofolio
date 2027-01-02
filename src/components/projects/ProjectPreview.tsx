import type { ImageView } from '@/server/cloudinary'

type Props = {
  kind: 'forecast' | 'sentiment' | 'telemetry' | 'image'
  /** Thumbnail 16:10 untuk `kind = 'image'`. */
  image?: ImageView | null
  /** Atribut `sizes` gambar; default untuk kartu kecil. */
  sizes?: string
}

export default function ProjectPreview({ kind, image, sizes = '(max-width: 700px) 92vw, 400px' }: Props) {
  if (kind === 'image' && image) {
    return (
      <div className="project-visual visual-image">
        <img src={image.src} srcSet={image.srcset} sizes={sizes} width={image.width} height={image.height} alt={image.alt} loading="lazy" />
      </div>
    )
  }

  if (kind === 'sentiment') {
    return (
      <div className="project-visual visual-sentiment" aria-hidden="true">
        <div className="donut" />
        <div className="metric"><strong>NLP</strong><small>Sentiment Analysis</small></div>
      </div>
    )
  }

  if (kind === 'telemetry') {
    return (
      <div className="project-visual visual-telemetry" aria-hidden="true">
        <div className="visual-label"><span>Telemetry</span><span>Live Signal</span></div>
        <div className="bars">{[25, 42, 31, 57, 70, 49].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div>
      </div>
    )
  }

  return (
    <div className="project-visual visual-forecast" aria-hidden="true">
      <div className="visual-label"><span>Time Series</span><span>Forecast</span></div>
      <svg viewBox="0 0 240 72" preserveAspectRatio="none">
        <path d="M0 58 C30 64 48 45 76 38 S112 54 143 39 S168 30 185 12 S210 25 240 6" fill="none" stroke="var(--accent)" strokeWidth="2" />
        <path d="M0 64 C28 60 57 59 82 55 S125 59 150 49 S191 53 240 32" fill="none" stroke="var(--chart-compare)" strokeDasharray="4 4" />
      </svg>
    </div>
  )
}
