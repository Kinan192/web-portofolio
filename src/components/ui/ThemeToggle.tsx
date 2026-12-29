/**
 * Tombol ganti tema. Logikanya ada di ThemeScript.astro (delegasi klik), ikon & label diatur CSS,
 * jadi komponen ini juga bisa dirender statis dari file .astro tanpa hydrate.
 */
export default function ThemeToggle({ className = '', showLabel = false }: { className?: string; showLabel?: boolean }) {
  return (
    <button type="button" className={`theme-toggle${showLabel ? ' has-label' : ''} ${className}`} data-theme-toggle aria-label="Ganti tema terang/gelap" title="Ganti tema terang/gelap">
      <svg className="theme-icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
      </svg>
      <svg className="theme-icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" />
      </svg>
      {showLabel && <>
        <span className="theme-label-to-light" aria-hidden="true">Mode terang</span>
        <span className="theme-label-to-dark" aria-hidden="true">Mode gelap</span>
      </>}
    </button>
  )
}
