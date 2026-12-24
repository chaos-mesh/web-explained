import { describe, expect, it } from 'vitest'
import { chinese } from '../i18n/text'
import { momentsZh } from '../i18n/moments'
import { lessons, networkDelay, type Lab } from './catalog'
import { eventLog, guideFor, stamp } from './guide'
import { settingsFor, type Settings } from './settings'
import { simulate } from './simulation'

function lesson(lab: Lab, changes: Partial<Settings> = {}) {
  const settings = { ...settingsFor(lab.fields), ...changes }
  const sim = simulate(lab.id, settings)
  return {
    sim,
    steps: guideFor(lab, settings, sim),
    at: eventLog(lab, settings, sim),
  }
}

describe('lesson navigation and events', () => {
  it('keeps the five stops in chronological order and exposes each control once', () => {
    for (const lab of lessons) {
      const { steps, sim } = lesson(lab)
      expect(steps.map((s) => s.time)).toEqual([0, 2, sim.windows[0].start, sim.windows.at(-1)?.end, sim.total])
      expect(steps[1].targets?.length).toBeGreaterThan(0)
      expect(steps.flatMap((s) => s.fields).sort()).toEqual([...lab.fields].sort())
      expect(steps[2].time).toBeLessThanOrEqual(sim.preview)
      expect(steps[3].time).toBeGreaterThan(sim.preview)
    }
  })

  it('never shows future events, duplicates timestamps or loses a previous result when seeking', () => {
    for (const lab of lessons) {
      const { at, sim } = lesson(lab)
      const history = at(sim.total)
      const times = history.map((e) => e.time)
      expect(times).toEqual([...new Set(times)].sort((a, b) => a - b))
      for (const t of [sim.preview, 0, sim.total - 1, sim.windows[0].start, 2]) {
        expect(at(t)).toEqual(history.filter((e) => e.time <= t))
      }
    }
  })

  it('localizes the explanations without changing the samples, step times or event outcomes', () => {
    for (const lab of lessons) {
      const settings = settingsFor(lab.fields)
      const en = lesson(lab)
      const zh = simulate(lab.id, settings, chinese)
      const steps = guideFor(lab, settings, zh, chinese)
      const history = eventLog(lab, settings, zh, chinese)(zh.total)
      const readings = (sim: typeof zh) =>
        sim.samples.map(({ time, phase, latency, success, ready }) => ({ time, phase, latency, success, ready }))
      expect(readings(zh), lab.id).toEqual(readings(en.sim))
      expect(
        steps.map((s) => [s.stage, s.time, s.fields]),
        lab.id,
      ).toEqual(en.steps.map((s) => [s.stage, s.time, s.fields]))
      expect(
        history.map((e) => [e.time, e.title, e.tone]),
        lab.id,
      ).toEqual(en.at(en.sim.total).map((e) => [e.time, e.title, e.tone]))
      for (const item of [...steps, ...history]) expect(momentsZh[item.title], lab.id).toBeTruthy()
      for (const item of [...zh.events, ...steps, ...zh.samples]) expect(item.detail, lab.id).toMatch(/\p{Script=Han}/u)
    }
  })

  it('marks applied delays without mislabeling timeouts, skipped paths or recovered samples', () => {
    for (const lab of lessons.filter((item) => item.fields.includes('latency'))) {
      const { sim, at } = lesson(lab)
      for (const { start } of sim.windows) {
        expect(sim.samples[start].delayed, lab.id).toBe(true)
        expect(at(start).at(-1)?.tone, lab.id).toBe('warning')
      }
      expect(sim.samples[0].delayed, lab.id).toBe(false)
      expect(sim.samples.at(-1)?.delayed, lab.id).toBe(false)
    }
    const http = lessons.find((item) => item.id === 'http-delay')!
    const skipped = lesson(http, { path: '/health' })
    expect(skipped.sim.samples.some((point) => point.delayed)).toBe(false)
    expect(skipped.at(skipped.sim.total).some((entry) => entry.tone === 'warning')).toBe(false)
    const loss = lessons.find((item) => item.id === 'network-loss')!
    expect(lesson(loss, { loss: 100 }).sim.samples.some((point) => point.delayed)).toBe(false)
  })

  it('keeps the Pod kill question in sync with the selected scope', () => {
    const pod = lessons.find((lab) => lab.id === 'pod-kill')!
    const question = (replicas: number, mode: string) => lesson(pod, { replicas, mode }).steps[0].detail
    expect(question(3, 'all')).not.toBe(question(3, 'one'))
    expect(question(1, 'all')).toBe(question(1, 'one'))
  })

  it('shows the affected direction in the target event', () => {
    for (const [direction, arrow] of Object.entries({ to: '→', from: '←', both: '↔' })) {
      const { at } = lesson(networkDelay, { direction })
      expect(at(2).at(-1)?.detail).toBe(`Checkout ${arrow} Inventory`)
    }
  })

  it('reports the client timeout separately from the two-way trip', () => {
    expect(lesson(networkDelay).at(10).at(-1)).toMatchObject({ time: 10, detail: '200 OK · 240 ms', tone: 'good' })
    expect(lesson(networkDelay, { direction: 'both' }).at(10).at(-1)).toMatchObject({
      detail: 'Timeout · 300 ms',
      tone: 'problem',
    })
  })

  it('uses a single outcome when checks fail at the deadline or abort immediately', () => {
    const check = lessons.find((lab) => lab.id === 'status-check')!
    for (const abort of ['yes', 'no']) {
      for (const threshold of [1, 5]) {
        const { at, sim, steps } = lesson(check, { latency: 500, duration: 5, threshold, abort })
        const end = abort === 'yes' ? 5 + threshold : 10
        expect(steps[3].time).toBe(end)
        expect(at(end).filter((event) => event.time === end)).toHaveLength(1)
        expect(sim.samples[sim.preview].phase).toBe('Injected')
        expect(sim.samples[end].phase).toBe('Recovered')
      }
    }
  })

  it('shows each scheduled run and distinguishes simultaneous from sequential branches', () => {
    const schedule = lessons.find((lab) => lab.id === 'schedule')!
    const workflow = lessons.find((lab) => lab.id === 'workflow')!
    for (const [lab, execution, expected] of [
      [schedule, 'Serial', [18, 33]],
      [workflow, 'Serial', [10, 40]],
      [workflow, 'Parallel', [10]],
    ] as const) {
      const { at, sim } = lesson(lab, { execution })
      expect(
        at(sim.total)
          .filter((e) => e.title.startsWith('Request '))
          .map((e) => e.time),
      ).toEqual(expected)
    }
    expect(stamp(130)).toBe('02:10')
  })
})
