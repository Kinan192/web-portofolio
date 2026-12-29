/** Path SVG panah (viewBox 24×24, stroke). Dipakai Arrow.astro dan Arrow.tsx supaya bentuknya sama. */
export const ARROW_PATHS = {
  right: 'M5 12h14M13 6l6 6-6 6',
  left: 'M19 12H5M11 18l-6-6 6-6',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M18 13l-6 6-6-6',
  'up-right': 'M7 17 17 7M8.5 7H17v8.5',
} as const
export type ArrowDirection = keyof typeof ARROW_PATHS
