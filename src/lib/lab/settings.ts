export const services = ['Storefront', 'Checkout', 'Inventory'] as const

function range(label: string, min: number, max: number, step: number, initial: number, unit: string) {
  return { type: 'range', label, min, max, step, initial, unit } as const
}

function choices(label: string, items: Record<string, string>, initial: string, segmented = false) {
  return { type: 'choice', label, items, initial, segmented } as const
}

export type ReplicaCounts = Readonly<Record<string, number>>
export const defaultReplicas: ReplicaCounts = { checkout: 3, inventory: 1 }

export const fields = {
  link: choices('Traffic path', { front: 'Storefront → Checkout', back: 'Checkout → Inventory' }, 'back'),
  direction: choices('Direction', { to: 'To', from: 'From', both: 'Both' }, 'to', true),
  latency: range('Latency', 25, 600, 25, 200, 'ms'),
  duration: range('Duration', 5, 60, 5, 30, 's'),
  timeout: range('Request timeout', 100, 1000, 50, 300, 'ms'),
  loss: range('Packet loss', 5, 100, 5, 30, '%'),
  duplicate: range('Duplication', 5, 100, 5, 50, '%'),
  corrupt: range('Corruption', 5, 100, 5, 25, '%'),
  bandwidth: range('Bandwidth', 1, 8, 1, 4, 'Mbit/s'),
  service: choices('Target service', { checkout: 'Checkout', inventory: 'Inventory' }, 'checkout'),
  mode: choices('Selection mode', { one: 'One pod', all: 'All pods' }, 'one', true),
  replicas: range('Replicas', 1, 3, 1, defaultReplicas.checkout, ''),
  path: choices('Match path', { '/orders': '/orders', '/health': '/health' }, '/orders', true),
  cpu: range('CPU load', 10, 100, 10, 80, '%'),
  size: range('Memory allocation', 32, 256, 32, 128, 'MiB'),
  skew: range('Clock offset', 10, 120, 10, 60, 's'),
  percent: range('Affected reads', 10, 100, 10, 100, '%'),
  probability: range('Failure probability', 10, 100, 10, 50, '%'),
  interval: range('Run every', 10, 30, 5, 15, 's'),
  execution: choices('Execution', { Serial: 'Serial', Parallel: 'Parallel' }, 'Serial', true),
  threshold: range('Failure threshold', 1, 5, 1, 3, 'checks'),
  abort: choices('Abort on failure', { yes: 'Yes', no: 'No' }, 'yes', true),
  cluster: choices('Remote cluster', { east: 'shop-east', west: 'shop-west' }, 'east', true),
}

export type Field = keyof typeof fields
export type Settings = { [K in Field]: (typeof fields)[K]['initial'] }
export type Value = string | number

function initialValue(key: Field, service: string | null) {
  if (key === 'replicas' && service && Object.hasOwn(defaultReplicas, service)) return defaultReplicas[service]
  return fields[key].initial
}

// The URL, form and simulation all go through the same bounds and allowlist.
export function settingsFor(active: readonly Field[], params = new URLSearchParams()): Settings {
  const service = active.includes('service') ? params.get('service') : null
  return Object.fromEntries(
    (Object.keys(fields) as Field[]).map((key) => {
      const field = fields[key]
      if (!active.includes(key)) return [key, field.initial]
      const raw = params.get(key)
      if (raw !== null) {
        if (field.type === 'choice' && Object.hasOwn(field.items, raw)) return [key, raw]
        if (field.type === 'range') {
          const n = Number(raw)
          if (n >= field.min && n <= field.max && (n - field.min) % field.step === 0) return [key, n]
        }
      }
      return [key, initialValue(key, service)]
    }),
  ) as Settings
}

export function serialize(active: readonly Field[], values: Settings) {
  const params = new URLSearchParams()
  for (const key of active) {
    if (values[key] !== initialValue(key, values.service)) params.set(key, String(values[key]))
  }
  return params
}

export function pathIndex(link: string) {
  return link === 'front' ? 0 : 1
}
export function targetIndex(service: string) {
  return service === 'checkout' ? 1 : 2
}
