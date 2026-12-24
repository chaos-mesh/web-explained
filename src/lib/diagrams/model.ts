import type { Translate } from '../i18n/text'
import type { Experiment } from '../lab/catalog'
import type { Settings } from '../lab/settings'
import type { LinkEffect, Sample } from '../lab/simulation'
import type { Window } from '../lab/timeline'

export const sheet = {
  laptop: [52, 65, 280, 304],
  server: [409, 67, 289, 293],
  db: [784, 72, 240, 280],
  browser: [1132, 76, 271, 291],
  switch: [40, 456, 313, 213],
  pod: [429, 414, 250, 288],
  controller: [744, 414, 309, 283],
  chip: [1103, 429, 308, 256],
  ssd: [48, 752, 295, 268],
  ram: [398, 779, 297, 249],
  monitor: [774, 764, 241, 281],
  nas: [1106, 754, 296, 299],
} as const

export type Context = {
  tr?: Translate
  id: Experiment
  settings: Settings
  point: Sample
  windows: Window[]
  selecting: boolean
  compact: boolean
}
type Tone = 'accent' | 'danger' | 'good'
export type Device = {
  icon: keyof typeof sheet | 'clock' | 'method' | 'file'
  name: string
  detail?: string
  tone?: Tone
  selected?: boolean
  dim?: boolean
  fill?: number
  clockSeconds?: number
}
export type Connection = {
  label?: string
  extra?: string
  active?: boolean
  solid?: boolean
  blocked?: boolean
  direction?: string
  quiet?: boolean
  effect?: LinkEffect | 'error' | 'wrong-address'
  rate?: number
  delay?: number
  elbow?: number
}

export function box(x: number, y: number, w: number, h: number, title: string, detail = '', solid = false, stat = '') {
  return { x, y, w, h, title, detail, solid, stat }
}
export function node(x: number, y: number, size: number, base: number, device: Device) {
  return { x, y, size, base, ...device }
}
export function wire(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  connection: Connection,
  x = (x1 + x2) / 2,
  y = (y1 + y2) / 2,
) {
  return { x1, y1, x2, y2, x, y, ...connection }
}

export type Scene = {
  boxes: ReturnType<typeof box>[]
  nodes: ReturnType<typeof node>[]
  links: ReturnType<typeof wire>[]
}
// Account for CJK fallback fonts and arrows outside the Latin monospace cell.
export function labelWidth(value = '') {
  return Array.from(value).reduce((width, ch) => width + (/\p{Script=Han}|[↔↕←↑→↓]/u.test(ch) ? 1 : 0.61), 0)
}

export function badgeHeight(link: Connection) {
  return link.extra || link.effect === 'corrupt' ? 38 : link.active ? 24 : 22
}

export function badgeSize(link: Connection, font: number) {
  const padding = 10
  const icon = !link.active ? 0 : link.effect ? 17 : 12
  const text = Math.max(
    labelWidth(link.label),
    labelWidth(link.extra),
    link.effect === 'corrupt' ? labelWidth('1011 → 1001') : 0,
  )
  const width = Math.ceil(text * font) + 2 * padding + icon
  return { width, height: badgeHeight(link), icon, padding }
}

export function bounds(compact: boolean) {
  return compact ? { width: 424, height: 306 } : { width: 852, height: 348 }
}
