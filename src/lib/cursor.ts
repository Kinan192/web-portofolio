// Kursor khusus situs publik: titik yang presisi + cincin yang menyusul dan berubah bentuk.
//   logo/chip tools → membungkus bentuknya · tautan & tombol → membesar · carousel → panah geser
//   potret About → bingkai lensa · dialog & iframe → kursor bawaan
// Hanya untuk mouse. Dengan reduced motion atau forced colors, kursor bawaan dipakai.

import { uiScale } from './uiScale'

const SNAP = '.tool-chip, .hero-orbit span'
const ACTION = 'a, button, [role="button"], summary'
const EASE = 0.2
const SIZE = { idle: 32, action: 52, drag: 66, lens: 196 }
const SNAP_PADDING = 6
/** Seberapa jauh cincin ikut tertarik ke kursor saat membungkus logo. */
const PULL = 0.14

type Mode = 'idle' | 'action' | 'drag' | 'lens' | 'snap'

function setup() {
  const root = document.documentElement
  const cursor = document.createElement('div')
  cursor.className = 'cursor'
  cursor.setAttribute('aria-hidden', 'true')
  cursor.innerHTML = '<div class="cursor-ring"></div><div class="cursor-dot"></div><div class="cursor-label"></div>'
  document.body.appendChild(cursor)
  const [ring, dot, label] = [...cursor.children] as [HTMLElement, HTMLElement, HTMLElement]

  const pointer = { x: 0, y: 0 }
  let scale = uiScale()
  window.addEventListener('resize', () => { scale = uiScale() })
  const shape = { x: 0, y: 0, width: 0, height: 0, radius: 0 }
  let active = false
  let pressed = false
  let frameId = 0
  let mode: Mode = 'idle'
  let snapped: HTMLElement | null = null
  let colorSource: Element | null = null

  /** Chip bisa tertutup tautan selebar kartu, jadi dicari juga di bawah elemen teratas. */
  function findSnap(top: Element) {
    const direct = top.closest<HTMLElement>(SNAP)
    if (direct) return direct
    const card = top.closest('.spotlight')
    if (!card) return null
    return document.elementsFromPoint(pointer.x, pointer.y)
      .map(element => element.closest<HTMLElement>(SNAP))
      .find(element => element && card.contains(element)) ?? null
  }

  /** Tandai logo yang ditunjuk: `:hover` tidak sampai ke chip yang tertutup tautan kartu. */
  function point(element: HTMLElement | null) {
    if (element === snapped) return
    snapped?.classList.remove('is-pointed')
    element?.classList.add('is-pointed')
    snapped = element
  }

  function inspect() {
    const top = document.elementFromPoint(pointer.x, pointer.y)
    if (!top || top.closest('dialog, iframe')) { cursor.classList.remove('is-visible'); point(null); return }
    cursor.classList.add('is-visible')
    point(findSnap(top))
    const next: Mode = snapped ? 'snap'
      : top.closest('.gallery-stage') ? 'drag'
      : top.closest(ACTION) ? 'action'
      : top.closest('.about-portrait.is-ready') ? 'lens' : 'idle'
    if (next !== mode) cursor.dataset.mode = mode = next
    const text = snapped?.dataset.cursorLabel ?? ''
    if (text && text !== label.textContent) label.textContent = text
    cursor.classList.toggle('has-label', Boolean(text))
    // Warna kursor diwariskan lewat --cursor-color, misalnya putih di panel biru.
    if (top !== colorSource) {
      colorSource = top
      cursor.style.setProperty('--cursor', getComputedStyle(top).getPropertyValue('--cursor-color'))
    }
  }

  function target() {
    if (snapped) {
      const box = snapped.getBoundingClientRect()
      const centerX = box.left + box.width / 2
      const centerY = box.top + box.height / 2
      const padding = SNAP_PADDING * scale
      const height = box.height + padding * 2
      return {
        x: centerX + (pointer.x - centerX) * PULL,
        y: centerY + (pointer.y - centerY) * PULL,
        width: box.width + padding * 2,
        height,
        radius: Math.min(height / 2, parseFloat(getComputedStyle(snapped).borderRadius) + padding || height / 2),
      }
    }
    const size = SIZE[mode as keyof typeof SIZE] * (pressed ? 0.8 : 1) * scale
    return { ...pointer, width: size, height: size, radius: size / 2 }
  }

  function frame() {
    inspect()
    const goal = target()
    let moving = false
    for (const key of ['x', 'y', 'width', 'height', 'radius'] as const) {
      const gap = goal[key] - shape[key]
      shape[key] += gap * EASE
      if (Math.abs(gap) > 0.2) moving = true
    }
    dot.style.transform = `translate(${pointer.x}px, ${pointer.y}px)`
    ring.style.width = `${shape.width}px`
    ring.style.height = `${shape.height}px`
    ring.style.borderRadius = `${shape.radius}px`
    ring.style.transform = `translate(${shape.x - shape.width / 2}px, ${shape.y - shape.height / 2}px)`
    label.style.transform = `translate(${shape.x}px, ${shape.y + shape.height / 2 + 8}px) translateX(-50%)`
    frameId = active && moving ? requestAnimationFrame(frame) : 0
  }
  const wake = () => { if (active && !frameId) frameId = requestAnimationFrame(frame) }

  function hide() {
    active = false
    point(null)
    root.classList.remove('has-cursor')
    cursor.classList.remove('is-visible')
  }

  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') { hide(); return }
    pointer.x = event.clientX
    pointer.y = event.clientY
    if (!active) {
      // Muncul tepat di posisi mouse, bukan meluncur dari sudut layar.
      active = true
      Object.assign(shape, pointer, { width: 0, height: 0, radius: 0 })
      root.classList.add('has-cursor')
    }
    wake()
  }, { passive: true })
  window.addEventListener('scroll', wake, { passive: true })
  // Elemen bisa bergerak ke bawah kursor yang diam (logo di hero, deretan tools).
  document.addEventListener('pointerover', wake, { passive: true })
  document.addEventListener('pointerdown', () => { pressed = true; wake() })
  document.addEventListener('pointerup', () => { pressed = false; wake() })
  document.addEventListener('pointercancel', () => { pressed = false; wake() })
  root.addEventListener('pointerleave', hide)
}

if (window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)').matches) setup()
