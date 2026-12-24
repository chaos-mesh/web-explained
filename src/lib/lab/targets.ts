import { services } from './settings'

export const namespace = 'demo-shop'
const selector = (app: string) => ({ namespaces: [namespace], labelSelectors: { app: app.toLowerCase() } })
export const pods = (app: string, mode = 'all') => ({ mode, selector: selector(app) })

export function traffic(index: number, direction: string) {
  return { ...pods(services[index]), direction, target: pods(services[index + 1]) }
}

export function networkDelay(index: number, latency: number, direction = 'to') {
  return { action: 'delay', ...traffic(index, direction), delay: { latency: latency + 'ms' } }
}
