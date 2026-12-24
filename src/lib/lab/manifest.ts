import { dump, YAML11_SCHEMA } from 'js-yaml'
import type { Experiment, Lab } from './catalog'
import { pathIndex, type Settings } from './settings'

import { namespace, pods, traffic, networkDelay } from './targets'
import { scheduleSpec } from './schedules'
import { workflowSpec } from './workflows'

function spec(id: Experiment, s: Settings) {
  const duration = s.duration + 's'
  const delay = s.latency + 'ms'
  const path = pathIndex(s.link)
  const selected = pods(s.service, s.mode)
  const name = s.service + '.demo-shop.svc.cluster.local'
  const secretName = 'example-cloud-credentials'
  switch (id) {
    case 'network-delay':
      return { ...networkDelay(path, s.latency, s.direction), duration }
    case 'network-loss':
    case 'network-duplicate':
    case 'network-corrupt': {
      const action = id === 'network-duplicate' ? 'duplicate' : id === 'network-corrupt' ? 'corrupt' : 'loss'
      return {
        action,
        ...traffic(path, s.direction),
        [action]: { [action]: String(s[action]), correlation: '0' },
        duration,
      }
    }
    case 'network-bandwidth':
      return {
        action: 'bandwidth',
        ...traffic(path, 'to'),
        bandwidth: { rate: s.bandwidth + 'mbit', limit: 20971520, buffer: 10000 },
        duration,
      }
    case 'network-netem':
      return { ...networkDelay(path, s.latency), action: 'netem', loss: { loss: String(s.loss) }, duration }
    case 'network-partition':
      return { action: 'partition', ...traffic(path, s.direction), duration }
    case 'pod-kill':
      return { action: id, ...selected }
    case 'pod-failure':
      return { action: id, ...selected, duration }
    case 'container-kill':
      return { action: id, ...selected, containerNames: [s.service] }
    case 'http-delay':
    case 'http-abort':
      return {
        ...pods('checkout'),
        port: 8080,
        path: s.path,
        target: 'Response',
        ...(id === 'http-delay' ? { delay } : { abort: true }),
        duration,
      }
    case 'dns-random':
    case 'dns-error':
      return {
        action: id === 'dns-error' ? 'error' : 'random',
        ...pods(s.service === 'checkout' ? 'storefront' : 'checkout'),
        patterns: [name],
        duration,
      }
    case 'stress-cpu':
    case 'stress-memory':
      return {
        ...pods(s.service),
        containerNames: [s.service],
        stressors:
          id === 'stress-cpu' ? { cpu: { workers: 1, load: s.cpu } } : { memory: { workers: 1, size: s.size + 'MiB' } },
        duration,
      }
    case 'io-latency':
    case 'io-fault':
      return {
        action: id === 'io-fault' ? 'fault' : 'latency',
        ...pods('inventory'),
        volumePath: '/data',
        path: '/data/stock.bin',
        methods: ['read'],
        percent: s.percent,
        ...(id === 'io-fault' ? { errno: 5 } : { delay }),
        duration,
      }
    case 'jvm-latency':
      return {
        action: 'latency',
        ...pods('inventory'),
        containerNames: ['inventory'],
        class: 'shop.Stock',
        method: 'lookup',
        latency: s.latency,
        duration,
      }
    case 'time-skew':
      return { ...pods(s.service), timeOffset: '+' + s.skew + 's', clockIds: ['CLOCK_REALTIME'], duration }
    case 'block-delay':
      return { action: 'delay', ...pods('inventory'), volumeName: 'stock', delay: { latency: delay }, duration }
    case 'kernel-failure':
      return {
        ...pods('inventory', 'one'),
        failKernRequest: { callchain: [{ funcname: '__x64_sys_read' }], failtype: 0, probability: s.probability },
        duration,
      }
    case 'host-delay':
      return {
        action: 'network-delay',
        ...pods('checkout', 'one'),
        'network-delay': { device: 'eth0', 'ip-address': '192.0.2.25', latency: delay },
        duration,
      }
    case 'aws-stop':
      return { action: 'ec2-stop', secretName, awsRegion: 'us-east-2', ec2Instance: 'i-example-inventory', duration }
    case 'azure-stop':
      return {
        action: 'vm-stop',
        secretName,
        subscriptionID: 'example-subscription',
        resourceGroupName: 'demo-shop',
        vmName: 'inventory',
        duration,
      }
    case 'gcp-stop':
      return {
        action: 'node-stop',
        secretName,
        project: 'example-shop',
        zone: 'us-central1-a',
        instance: 'inventory',
        duration,
      }
    case 'schedule':
    case 'scheduled-delay':
      return scheduleSpec(s, id === 'scheduled-delay')
    case 'workflow':
    case 'status-check':
      return workflowSpec(s, id === 'status-check')
    case 'remote-cluster':
      return { remoteCluster: 'shop-' + s.cluster, ...networkDelay(1, s.latency), duration }
  }
}

export function manifest(lab: Lab, s: Settings) {
  return {
    apiVersion: 'chaos-mesh.org/v1alpha1',
    kind: lab.category.kind,
    metadata: { name: lab.id, namespace },
    spec: spec(lab.id, s),
  }
}

export function toYaml(lab: Lab, s: Settings) {
  // Keep the fixed single namespace on one line, even inside nested selectors.
  return dump(manifest(lab, s), { schema: YAML11_SCHEMA }).replace(
    /namespaces:\n +- demo-shop$/gm,
    'namespaces: [demo-shop]',
  )
}
