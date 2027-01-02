// Animasi judul: huruf muncul dari kiri ke kanan dengan kursor ketik, sekali saat judul terlihat.
// Dipakai lewat atribut `data-type-in`. Tanpa JS atau saat reduced motion, judul langsung tampil.

const CHAR_MS = 42
const MAX_MS = 1100
const CARET_LINGER_MS = 900

function split(title: HTMLElement) {
  const chars: HTMLElement[] = []
  const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT)
  const texts: Text[] = []
  while (walker.nextNode()) texts.push(walker.currentNode as Text)
  texts.forEach(text => {
    const fragment = document.createDocumentFragment()
    for (const char of (text.textContent ?? '').replace(/\s+/g, ' ')) {
      const span = document.createElement('span')
      span.className = 'type-char'
      span.textContent = char
      fragment.append(span)
      chars.push(span)
    }
    text.replaceWith(fragment)
  })
  return chars
}

function play(title: HTMLElement, chars: HTMLElement[], original: string) {
  const step = Math.min(CHAR_MS, MAX_MS / chars.length)
  const start = performance.now()
  let shown = 0
  const frame = (time: number) => {
    const target = Math.min(chars.length, Math.floor((time - start) / step) + 1)
    if (target > shown) {
      chars[shown - 1]?.classList.remove('has-caret')
      for (; shown < target; shown++) chars[shown]!.classList.add('is-shown')
      chars[shown - 1]!.classList.add('has-caret')
    }
    if (shown < chars.length) requestAnimationFrame(frame)
    // Kembalikan HTML semula supaya kerning, seleksi, dan pembaca layar normal lagi.
    else window.setTimeout(() => { title.innerHTML = original; title.removeAttribute('aria-label') }, CARET_LINGER_MS)
  }
  requestAnimationFrame(frame)
}

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return
      observer.unobserve(entry.target)
      pending.get(entry.target)?.()
    })
  }, { rootMargin: '0px 0px -12% 0px' })
  const pending = new Map<Element, () => void>()
  document.querySelectorAll<HTMLElement>('[data-type-in]').forEach(title => {
    const original = title.innerHTML
    title.setAttribute('aria-label', (title.textContent ?? '').replace(/\s+/g, ' ').trim())
    const chars = split(title)
    if (!chars.length) return
    pending.set(title, () => play(title, chars, original))
    observer.observe(title)
  })
}
