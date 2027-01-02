// Cahaya warna yang mengikuti kursor di kartu `.spotlight` (gayanya di styles/components/spotlight.css).
// Satu listener untuk seluruh halaman, jadi berlaku juga untuk kartu di dialog dan island React.
document.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return
  const card = event.target.closest<HTMLElement>('.spotlight')
  if (!card) return
  const box = card.getBoundingClientRect()
  card.style.setProperty('--spot-x', `${event.clientX - box.left}px`)
  card.style.setProperty('--spot-y', `${event.clientY - box.top}px`)
}, { passive: true })
