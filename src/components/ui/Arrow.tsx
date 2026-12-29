import { ARROW_PATHS, type ArrowDirection } from './arrows'

/** Ikon panah SVG yang selalu rata tengah (versi React dari Arrow.astro). */
export default function Arrow({ dir = 'right' }: { dir?: ArrowDirection }) {
  return (
    <span className="arrow-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={ARROW_PATHS[dir]} /></svg>
    </span>
  )
}
