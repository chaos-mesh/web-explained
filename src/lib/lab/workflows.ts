import type { Settings } from './settings'
import { networkDelay } from './targets'
import { timed, type Group } from './lesson'

export const workflows = [
  {
    title: 'Workflows',
    categories: [
      {
        name: 'Workflow',
        kind: 'Workflow',
        doc: 'run-serial-or-parallel-experiments',
        lessons: [
          {
            id: 'workflow',
            title: 'Network workflow',
            description: 'Run two network faults in sequence or at the same time.',
            tryIt:
              'Switch to Parallel. Both links slow down together, adding two delays to a single trip through the store.',
            fields: ['execution', 'latency', ...timed],
          },
        ],
      },
      {
        name: 'Status check',
        kind: 'Workflow',
        doc: 'status-check-in-workflow',
        lessons: [
          {
            id: 'status-check',
            title: 'Status check',
            description: 'Use repeated HTTP failures to abort a workflow before its deadline.',
            tryIt:
              'Raise the latency until the store times out, then turn off automatic abort. The HTTP check observes the store’s response each second.',
            fields: ['threshold', 'abort', 'latency', ...timed],
          },
        ],
      },
    ],
  },
] as const satisfies readonly Group[]

// Workflow templates use deadline, whereas standalone experiments use spec.duration.
export function workflowSpec(s: Settings, checked: boolean) {
  const deadline = s.duration + 's'
  const delay = (name: string, link: number) => ({
    name,
    templateType: 'NetworkChaos',
    deadline,
    networkChaos: networkDelay(link, s.latency),
  })
  const first = delay('slow-checkout', 0)
  const second = checked
    ? {
        name: 'check-store',
        templateType: 'StatusCheck',
        deadline,
        abortWithStatusCheck: s.abort === 'yes',
        statusCheck: {
          mode: 'Continuous',
          type: 'HTTP',
          intervalSeconds: 1,
          timeoutSeconds: 2,
          failureThreshold: s.threshold,
          http: {
            url: 'http://storefront.demo-shop.svc.cluster.local/orders',
            method: 'GET',
            criteria: { statusCode: '200' },
          },
        },
      }
    : delay('slow-inventory', 1)
  return {
    entry: 'shop',
    templates: [
      { name: 'shop', templateType: checked ? 'Parallel' : s.execution, children: [first.name, second.name] },
      first,
      second,
    ],
  }
}
