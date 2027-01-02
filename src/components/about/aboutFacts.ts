import type { TimelineItem } from './types'

const MAX_FACTS = 3

/** Fakta singkat About dari timeline CMS: entri terbaru untuk tiap label, maksimal 3, urutan tetap. */
export function aboutFacts(timeline: TimelineItem[]) {
  const latest = new Map<string, TimelineItem>()
  for (const item of timeline) {
    latest.delete(item.label)
    latest.set(item.label, item)
  }
  return [...latest.values()].slice(-MAX_FACTS)
}
