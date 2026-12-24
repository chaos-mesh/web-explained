import { describe, expect, it } from 'vitest'
import { load, YAML11_SCHEMA } from 'js-yaml'
import { lessons, type Experiment } from './catalog'
import { fields, settingsFor, serialize, type Settings } from './settings'
import { pods } from './lesson'
import { manifest, toYaml } from './manifest'
import { simulate } from './simulation'

function run(id: Experiment, changes: Partial<Settings> = {}) {
  const result = simulate(id, { ...settingsFor([]), ...changes })
  return { ...result, at: result.samples[result.preview] }
}

describe('simulated shop', () => {
  it('applies per-packet delays and caps the time a caller waits', () => {
    const single = run('network-delay')
    expect(single.at.latency).toBe(240)
    expect(single.at.success).toBe(100)
    const both = run('network-delay', { direction: 'both' })
    expect(both.at.success).toBe(0)
    expect(both.at.latency).toBe(300)
    expect(both.samples[34].phase).toBe('Injected')
    expect(both.samples[35].latency).toBe(40)
    expect(run('network-delay', { direction: 'both', timeout: 500 }).at.latency).toBe(440)
  })
  it('separates packet loss and whole request failures', () => {
    expect(run('network-loss', { loss: 50, direction: 'both' }).at.success).toBe(25)
    expect(run('network-loss', { loss: 50, direction: 'from' }).at.success).toBe(50)
  })
  it('models transport effects, bandwidth and the combined netem average', () => {
    const copies = run('network-duplicate', { duplicate: 100, direction: 'both' })
    expect(copies.at).toMatchObject({ success: 100, latency: 40 })
    expect(copies.at.links.get(1)).toMatchObject({ effect: 'duplicate', direction: 'both' })
    expect(run('network-corrupt', { corrupt: 50, direction: 'both' }).at.success).toBe(25)
    expect(run('network-corrupt', { corrupt: 100 }).at.links.get(1)?.blocked).toBe(true)
    expect(run('network-bandwidth', { bandwidth: 4 }).at).toMatchObject({ latency: 200, success: 100 })
    expect(run('network-bandwidth', { bandwidth: 1 }).at).toMatchObject({ latency: 300, success: 0 })
    expect(run('network-netem', { loss: 30, latency: 200 }).at).toMatchObject({ latency: 258, success: 70 })
    expect(run('network-netem', { loss: 30, latency: 400 }).at).toMatchObject({ latency: 300, success: 0 })
  })
  it('distinguishes one-shot pod actions, spare replicas and workload readiness', () => {
    expect(run('pod-kill').at).toMatchObject({ ready: 2, success: 100 })
    expect(run('pod-kill', { replicas: 1 }).at.success).toBe(0)
    expect(run('container-kill', { mode: 'all' }).at.ready).toBe(0)
    expect(run('container-kill').samples[9].ready).toBe(3)
    expect(run('pod-kill').samples[9].ready).toBe(2)
    expect(run('pod-failure').samples[35].phase).toBe('Restarting')
  })
  it.each(['pod-kill', 'container-kill', 'pod-failure', 'schedule'] as const)(
    'shows the effect of losing one replica on each service in %s',
    (id) => {
      const lab = lessons.find((entry) => entry.id === id)!
      const checkout = simulate(id, settingsFor(lab.fields))
      const inventory = simulate(id, settingsFor(lab.fields, new URLSearchParams('service=inventory')))
      expect(checkout.samples[0].ready).toBe(3)
      expect(inventory.samples[0].ready).toBe(1)
      expect(checkout.samples[checkout.preview]).toMatchObject({ ready: 2, success: 100 })
      expect(inventory.samples[inventory.preview]).toMatchObject({ ready: 0, success: 0 })
      expect(inventory.samples.at(-1)).toMatchObject({ ready: 1, success: 100 })
    },
  )
  it('shares only overrides of the selected service’s default replica count', () => {
    for (const [query, replicas, override] of [
      ['', 3, null],
      ['replicas=1', 1, '1'],
      ['service=inventory', 1, null],
      ['service=inventory&replicas=0', 1, null],
      ['service=inventory&replicas=3', 3, '3'],
      ['replicas=2&service=inventory', 2, '2'],
      ['service=constructor', 3, null],
    ] as const) {
      const settings = settingsFor(pods, new URLSearchParams(query))
      const link = serialize(pods, settings)
      expect(settings.replicas, query).toBe(replicas)
      expect(link.get('replicas'), query).toBe(override)
      expect(settingsFor(pods, link), query).toEqual(settings)
    }
    const other = settingsFor(['service'], new URLSearchParams('service=inventory&replicas=1'))
    expect(other).toEqual({ ...settingsFor([]), service: 'inventory' })
  })
  it('keeps nonmatching traffic healthy and models partial file failures', () => {
    expect(run('http-abort', { path: '/health' }).at.success).toBe(100)
    expect(run('http-abort').at.success).toBe(0)
    expect(run('io-latency', { percent: 50, latency: 500 }).at).toMatchObject({ success: 50, latency: 170 })
  })
  it('models two schedule runs and serial versus parallel workflows', () => {
    expect(run('schedule').windows.map((w) => w.start)).toEqual([15, 30])
    expect(run('workflow').samples[35].links.has(1)).toBe(true)
    expect(run('workflow', { execution: 'Parallel' }).at).toMatchObject({ success: 0, latency: 300 })
  })
  it('ends short schedule previews after recovery but before the third run', () => {
    const interval = fields.interval.min
    for (const id of ['schedule', 'scheduled-delay'] as const) {
      const { total, windows } = run(id, { interval })
      expect(total).toBeGreaterThan(windows[1].ready)
      expect(total).toBeLessThan(3 * interval)
    }
  })
  it('aborts a workflow only after the configured failures and with abort enabled', () => {
    const failure = { latency: 500, threshold: 3 }
    expect(run('status-check', failure).windows[0].end).toBe(8)
    expect(run('status-check', { ...failure, abort: 'no' }).windows[0].end).toBe(35)
    expect(run('status-check').windows[0].end).toBe(35)
    const tied = run('status-check', { latency: 500, abort: 'no', threshold: 5, duration: 5 })
    expect(tied.events.filter((e) => e.time === 10)).toHaveLength(1)
    expect(tied.samples[10].phase).toBe('Recovered')
  })
  it('distinguishes selecting callers from injecting DNS failures', () => {
    const dns = run('dns-error', { service: 'inventory' })
    const selected = dns.events.find((event) => event.targets)
    expect(selected?.targets).toEqual([1])
    expect(dns.samples[selected!.time].success).toBe(100)
    expect(dns.at.success).toBe(0)
  })
  it('rejects unsupported option and out-of-range inputs', () => {
    const s = settingsFor(
      ['mode', 'duration', 'latency'],
      new URLSearchParams('mode=constructor&latency=1&duration=999999&link=front'),
    )
    expect(s).toEqual(settingsFor([]))
  })
  it('uses the action-specific duration and workflow fields', () => {
    for (const lab of lessons) {
      const spec = manifest(lab, settingsFor(lab.fields)).spec
      if (lab.id === 'pod-kill' || lab.id === 'container-kill') expect(spec).not.toHaveProperty('duration')
      if (lab.id === 'workflow') {
        expect(spec).toHaveProperty('templates.1.deadline', '30s')
        expect(spec).not.toHaveProperty('templates.1.networkChaos.duration')
      }
    }
  })
  it('round-trips all lessons, preserves a valid timeline and always recovers', () => {
    for (const lab of lessons) {
      const params = new URLSearchParams()
      for (const key of lab.fields) {
        const f = fields[key]
        params.set(key, f.type === 'range' ? String(f.max) : Object.keys(f.items)[0])
      }
      const s = settingsFor(lab.fields, params)
      expect(settingsFor(lab.fields, serialize(lab.fields, s))).toEqual(s)
      expect(load(toYaml(lab, s), { schema: YAML11_SCHEMA })).toEqual(manifest(lab, s))
      const sim = simulate(lab.id, s)
      expect(sim.samples[sim.preview].phase).toBe('Injected')
      expect(sim.samples[sim.total]).toMatchObject({ success: 100, latency: 40, phase: 'Recovered' })
      expect(sim.events.every((e, i, a) => e.time <= sim.total && (!i || a[i - 1].time < e.time))).toBe(true)
    }
  })
})
