import { pathIndex, type Settings } from './settings'
import { networkDelay, pods as selectPods } from './targets'
import { pods, type Group } from './lesson'

export const schedules = [
  {
    title: 'Schedules',
    categories: [
      {
        name: 'Schedule',
        kind: 'Schedule',
        doc: 'define-scheduling-rules',
        lessons: [
          {
            id: 'schedule',
            title: 'Scheduled pod kills',
            description: 'Repeat a one-shot fault and compare two consecutive runs.',
            tryIt:
              'Select a single replica to expose the gap before a replacement is ready. The preview shows two runs of a continuing schedule.',
            fields: ['interval', ...pods],
          },
          {
            id: 'scheduled-delay',
            title: 'Scheduled delay',
            description: 'Add five seconds of network disruption at regular intervals.',
            tryIt:
              'Adjust the interval and compare the healthy time between two injections. The schedule continues after the preview.',
            fields: ['interval', 'link', 'latency', 'timeout', 'direction'],
          },
        ],
      },
    ],
  },
] as const satisfies readonly Group[]

// Shorter than the smallest interval, so a Forbid policy always admits the second run.
export const burstSeconds = 5

export function scheduleSpec(s: Settings, delay: boolean) {
  const rule = { schedule: '@every ' + s.interval + 's', historyLimit: 2, concurrencyPolicy: 'Forbid' }
  if (delay)
    return {
      ...rule,
      type: 'NetworkChaos',
      networkChaos: { ...networkDelay(pathIndex(s.link), s.latency, s.direction), duration: burstSeconds + 's' },
    }
  return { ...rule, type: 'PodChaos', podChaos: { action: 'pod-kill', ...selectPods(s.service, s.mode) } }
}
