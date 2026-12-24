import { describe, expect, it } from 'vitest'
import { lessons, type Experiment } from '../lab/catalog'
import { settingsFor, type Settings } from '../lab/settings'
import { simulate } from '../lab/simulation'
import { manifest } from '../lab/manifest'
import { diagram } from './diagram'
import { badgeSize, bounds } from './model'
import { chinese, english } from '../i18n/text'

function draw(id: Experiment, changes: Partial<Settings> = {}) {
  const settings = { ...settingsFor([]), ...changes }
  const { samples, preview, windows } = simulate(id, settings)
  return (time = preview, compact = false) =>
    diagram({ id, settings, point: samples[time], windows, selecting: time === 2, compact })
}

describe('scene and simulation agreement', () => {
  it('gives each lesson one section, one route and a visible target on both layouts', () => {
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length)
    for (const lab of lessons) {
      const kind = lab.category.kind
      expect(lab.section).toBe(kind === 'Schedule' ? 'Schedules' : kind === 'Workflow' ? 'Workflows' : 'Experiments')
      const { total, preview } = simulate(lab.id, settingsFor(lab.fields))
      const render = draw(lab.id, { mode: 'all' })
      for (const compact of [false, true]) {
        const { width, height } = bounds(compact)
        const selected = render(2, compact).nodes.filter((n) => n.selected)
        expect(selected.length, lab.id).toBeGreaterThan(0)
        for (const n of selected) {
          // Leave room for the selection border and the label above its baseline.
          const bottom = n.y + n.size / 2 + 4
          expect(n.base - bottom, lab.id).toBeGreaterThanOrEqual(compact ? 16 : 18)
        }
        expect(
          render(total, compact).links.some((l) => l.active),
          lab.id,
        ).toBe(false)
        const scene = render(preview, compact)
        expect(
          scene.links.some((l) => l.active),
          lab.id,
        ).toBe(true)
        for (const n of scene.nodes) {
          expect(n.x - n.size / 2).toBeGreaterThan(0)
          expect(n.x + n.size / 2).toBeLessThan(width)
          expect(n.y - n.size / 2).toBeGreaterThan(0)
          expect(n.base + 17).toBeLessThan(height)
        }
      }
    }
  })

  it('leaves space between the badges and group borders in both languages', () => {
    const tight = new Set<string>()
    for (const lab of lessons) {
      for (const tr of [english, chinese]) {
        for (const query of [
          '',
          'direction=both&duplicate=100&corrupt=100&loss=100&probability=100&execution=Parallel&cpu=100',
          'link=front&direction=from&duplicate=100&corrupt=100&loss=100&size=256',
        ]) {
          const settings = settingsFor(lab.fields, new URLSearchParams(query))
          const { samples, windows } = simulate(lab.id, settings, tr)
          for (const compact of [false, true]) {
            for (const time of [0, windows[0].start, windows[0].start + 1]) {
              const scene = diagram({
                id: lab.id,
                settings,
                windows,
                compact,
                tr,
                selecting: false,
                point: samples[time],
              })
              for (const link of scene.links.filter((link) => link.label)) {
                const { width, height } = badgeSize(link, compact ? 12.25 : 12.75)
                for (const b of scene.boxes) {
                  // The label can be wholly inside or outside a group, but must not touch its border.
                  const x = Math.abs(link.x - (b.x + b.w / 2)) - b.w / 2
                  const y = Math.abs(link.y - (b.y + b.h / 2)) - b.h / 2
                  if (x >= width / 2 + 7 || y >= height / 2 + 7) continue
                  if (x > -width / 2 - 7 || y > -height / 2 - 7)
                    tight.add([lab.id, compact ? 'small' : 'wide', link.label, b.title].join(' '))
                }
              }
            }
          }
        }
      }
    }
    expect([...tight]).toEqual([])
  })

  it('only changes pod identity after deletion, including repeated and all-pod kills', () => {
    const pods = draw('pod-kill')
    expect(pods(5).nodes.at(-1)).toMatchObject({ name: 'checkout-c', detail: 'Deleted' })
    expect(pods(6).nodes.at(-1)).toMatchObject({ name: 'checkout-d', detail: 'Starting' })
    expect(pods(12).nodes.at(-1)).toMatchObject({ name: 'checkout-d', detail: 'Ready' })
    expect(draw('container-kill')(6).nodes.at(-1)).toMatchObject({ name: 'checkout-c', detail: 'Restarting' })
    expect(draw('pod-failure')(35).nodes.at(-1)).toMatchObject({ name: 'checkout-c', detail: 'Probing' })
    const scheduled = draw('schedule', { mode: 'all', service: 'inventory', replicas: 2 })
    expect(
      scheduled(31)
        .nodes.slice(1)
        .map((n) => n.name),
    ).toEqual(['inventory-e', 'inventory-f'])
    expect(
      scheduled(31)
        .nodes.slice(1)
        .every((n) => n.detail === 'Starting'),
    ).toBe(true)
  })

  it('shows the selected link and direction, and only the active workflow branches', () => {
    const delay = draw('network-delay', { link: 'front', direction: 'from', latency: 500 })
    expect(delay().links[1]).toMatchObject({ active: true, direction: 'from' })
    expect(delay().links[2].active).toBeFalsy()
    expect(delay(10, true).links[1].label).toBe('↑ +500 ms')
    expect(draw('network-delay', { direction: 'from' })(10, true).links[2].label).toBe('→ +200 ms')
    const serial = draw('workflow')
    expect(serial(34).links.map((l) => !!l.active)).toEqual([false, true, false])
    expect(serial(35).links.map((l) => !!l.active)).toEqual([false, false, true])
    expect(draw('workflow', { execution: 'Parallel' })().links.filter((l) => l.active)).toHaveLength(2)
  })

  it('renders both network schedule runs from the same interval and delay as the manifest', () => {
    const lab = lessons.find((l) => l.id === 'scheduled-delay')!
    const settings = { ...settingsFor(lab.fields), interval: 10, latency: 125 }
    expect(manifest(lab, settings).spec).toMatchObject({
      schedule: '@every 10s',
      type: 'NetworkChaos',
      networkChaos: { duration: '5s', delay: { latency: '125ms' } },
    })
    const run = draw(lab.id, settings)
    expect([9, 10, 14, 15, 19, 20, 24, 25].map((t) => !!run(t).links[2].active)).toEqual([
      false,
      true,
      true,
      false,
      false,
      true,
      true,
      false,
    ])
  })

  it('distinguishes a filter miss, the DNS caller, and worker OOM from application failure', () => {
    expect(draw('http-abort', { path: '/health' })().links.some((l) => l.active)).toBe(false)
    expect(draw('http-delay')().links[0].direction).toBe('from')
    expect(draw('dns-error', { service: 'inventory' })(2).nodes.find((n) => n.selected)?.name).toBe('Checkout')
    expect(draw('stress-cpu', { cpu: 60 })().nodes.at(-1)?.fill).toBe(0.6)
    const oom = draw('stress-memory', { size: 256 })()
    expect(oom.nodes[1].detail).toBe('OOM killed')
    expect(oom.nodes[2].fill).toBe(64 / 256)
  })
})
