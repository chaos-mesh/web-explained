import { english, servicesZh } from '../i18n/text'
import { services, targetIndex } from '../lab/settings'
import { stamp } from '../lab/guide'
import { network } from './network'
import { stress, workload } from './workload'
import { box, node, wire, type Device, type Context, type Scene, type Connection } from './model'

type Flow = {
  left: string
  right: string
  scope?: string
  source: Device
  middle: Device
  target: Device
  first: Connection
  second: Connection
  fork?: boolean
}

// The second edge normally continues the chain. DNS resolution is a separate
// request from the caller, never a connection from a DNS server to the shop.
function flow(compact: boolean, f: Flow): Scene {
  if (compact)
    return {
      boxes: [box(5, 48, 121, 204, f.left, '', true), box(258, 6, 161, 294, f.right)],
      nodes: [node(65, 134, 81, 199, f.source), node(339, 68, 56, 116, f.middle), node(339, 220, 58, 269, f.target)],
      links: [
        wire(97, 122, 311, 74, f.first, 192, f.first.effect ? 62 : 101),
        f.fork
          ? wire(98, 145, 313, 214, f.second, 192, 175)
          : f.second.effect
            ? wire(400, 68, 400, 220, { ...f.second, elbow: 33 }, 324, 161)
            : wire(339, 139, 339, 191, f.second),
      ],
    }
  return {
    boxes: [box(16, 53, 184, 230, f.left, '', true), box(350, 19, 486, 308, f.right, f.scope)],
    nodes: [
      node(108, 151, 109, 228, f.source),
      node(f.fork ? 593 : 459, f.fork ? 87 : 111, f.fork ? 78 : 99, f.fork ? 139 : 183, f.middle),
      node(f.fork ? 593 : 728, f.fork ? 230 : 199, f.fork ? 78 : 108, f.fork ? 282 : 275, f.target),
    ],
    links: [
      f.fork
        ? wire(154, 139, 563, 87, f.first, 275, f.first.effect ? 90 : 124)
        : wire(151, 147, 418, 112, f.first, 275, f.first.effect ? 93 : 131),
      f.fork
        ? wire(154, 169, 562, 230, f.second, 275, 187)
        : wire(499, 119, 686, 193, f.second, 592, f.second.effect ? 106 : 156),
    ],
  }
}

export function diagram(context: Context): Scene {
  const { id, point, settings: s, compact, selecting, tr = english } = context
  const inventory: Device = { icon: 'server', name: tr('Inventory', servicesZh[2]), detail: tr('application', '应用') }
  const checkout: Device = { icon: 'server', name: tr('Checkout', servicesZh[1]), detail: tr('caller', '调用方') }
  const injected = point.phase === 'Injected'
  const index = targetIndex(s.service)
  const service = tr(services[index], servicesZh[index])
  const fault = (label: string, normal: string, props: Connection = {}): Connection =>
    injected ? { label, active: true, ...props } : { label: normal }
  const wait: Connection = { effect: 'delay', delay: s.latency }
  const delay = '+' + s.latency + ' ms'
  switch (id) {
    case 'network-delay':
    case 'network-duplicate':
    case 'network-loss':
    case 'network-corrupt':
    case 'network-partition':
    case 'network-bandwidth':
    case 'network-netem':
    case 'scheduled-delay':
    case 'workflow':
    case 'status-check':
      return network(context)
    case 'schedule':
    case 'container-kill':
    case 'pod-failure':
    case 'pod-kill':
      return workload(context)
    case 'stress-cpu':
    case 'stress-memory':
      return stress(context)
    case 'http-abort':
    case 'http-delay': {
      const matched = point.tag !== undefined
      return flow(compact, {
        left: tr('CALLER', '调用方'),
        right: tr('CHECKOUT POD', '结账服务 Pod'),
        scope: tr('port 8080', '端口 8080'),
        source: { icon: 'browser', name: tr('Storefront', servicesZh[0]), detail: 'GET /orders' },
        middle: { icon: 'switch', name: tr('HTTP proxy', 'HTTP 代理'), detail: s.path, selected: selecting },
        target: { icon: 'server', name: tr('Checkout', servicesZh[1]), detail: tr('port 8080', '端口 8080') },
        first: {
          label: matched ? point.tag : injected ? tr('No match', '未匹配') : tr('Response', '响应'),
          direction: 'from',
          active: matched,
          blocked: matched && id === 'http-abort',
          ...(matched && (id === 'http-abort' ? { effect: 'error' } : wait)),
        },
        second: { label: 'GET /orders' },
      })
    }
    case 'dns-error':
    case 'dns-random': {
      const source = services[index - 1]
      // Compare a sample answer with the intended service without doing a lookup.
      const address = s.service === 'checkout' ? '192.0.2.24' : '192.0.2.25'
      const answer = id === 'dns-random' ? '192.0.2.' + (90 + ((point.time * 7) % 10)) : tr('DNS error', 'DNS 错误')
      return flow(compact, {
        left: tr('CALLER', '调用方'),
        right: tr('SERVICE LOOKUP', '服务发现'),
        scope: s.service + '.demo-shop',
        fork: true,
        source: {
          icon: source === 'Storefront' ? 'browser' : 'server',
          name: tr(source, servicesZh[index - 1]),
          detail: tr('DNS client', 'DNS 客户端'),
          selected: selecting,
        },
        middle: { icon: 'switch', name: tr('DNS resolver', 'DNS 解析器'), detail: s.service },
        target: {
          icon: s.service === 'checkout' ? 'server' : 'db',
          name: service,
          detail: id === 'dns-random' ? address : injected ? tr('unreached', '未连接') : tr('reachable', '可访问'),
          dim: injected,
        },
        first: {
          ...fault(answer, tr('DNS lookup', 'DNS 查询'), {
            effect: id === 'dns-error' ? 'error' : 'wrong-address',
          }),
          direction: 'from',
          blocked: injected && id === 'dns-error',
        },
        second: {
          label: injected
            ? id === 'dns-error'
              ? tr('No address', '无地址')
              : tr('Wrong host', '主机错误')
            : tr('Connect', '连接'),
          quiet: injected,
        },
      })
    }
    case 'time-skew': {
      const expired = !point.success
      const localSeconds = point.time + (injected ? s.skew : 0)
      return flow(compact, {
        left: tr('AUTH', '认证'),
        right: tr('SERVICE CLOCK', '服务时钟'),
        scope: 'CLOCK_REALTIME',
        source: { icon: 'server', name: tr('Token issuer', '令牌签发方'), detail: '04:' + stamp(point.time) },
        middle: {
          icon: 'pod',
          name: service,
          detail: expired ? tr('Expired', '已过期') : tr('Valid', '有效'),
          tone: expired ? 'danger' : 'good',
          selected: selecting,
        },
        target: {
          icon: 'clock',
          clockSeconds: localSeconds,
          name: tr('Local time', '本地时间'),
          detail: '04:' + stamp(localSeconds),
        },
        first: { label: tr('60 s token', '令牌 60 秒') },
        second: fault('+' + s.skew + ' s', '+0 s'),
      })
    }
    case 'io-fault':
    case 'io-latency':
      return flow(compact, {
        left: tr('WORKLOAD', '工作负载'),
        right: tr('FILE SYSTEM', '文件系统'),
        scope: '/data/stock.bin',
        source: { ...inventory, selected: selecting },
        middle: { icon: 'file', name: 'stock.bin', detail: 'read()' },
        target: { icon: 'nas', name: tr('Volume', '存储卷'), detail: '/data' },
        first: { label: tr('File read', '读取文件') },
        second: {
          ...fault(id === 'io-fault' ? 'EIO' : delay, tr('Read', '读取'), {
            ...(id === 'io-fault' ? { effect: 'error' } : wait),
            rate: s.percent,
          }),
          blocked: injected && id === 'io-fault' && s.percent === 100,
        },
      })
    case 'block-delay':
      return flow(compact, {
        left: tr('WORKLOAD', '工作负载'),
        right: tr('BLOCK DEVICE', '块设备'),
        scope: tr('stock volume', '库存数据卷'),
        source: { ...inventory, selected: selecting },
        middle: { icon: 'nas', name: tr('Volume', '存储卷'), detail: 'stock' },
        target: { icon: 'ssd', name: tr('Disk', '磁盘'), detail: tr('2 block reads', '读取两个块') },
        first: { label: tr('Lookup', '查询') },
        second: fault('2 × ' + s.latency + ' ms', tr('Read', '读取'), { ...wait, delay: 2 * s.latency }),
      })
    case 'kernel-failure':
      return flow(compact, {
        left: tr('WORKLOAD', '工作负载'),
        right: tr('LINUX KERNEL', 'Linux 内核'),
        scope: '__x64_sys_read',
        source: { ...inventory, selected: selecting, detail: tr('one pod', '一个 Pod') },
        middle: { icon: 'chip', name: tr('Kernel', '内核'), detail: 'sys_read' },
        target: { icon: 'ram', name: tr('Memory', '内存'), detail: tr('allocation', '内存分配') },
        first: { label: 'read()' },
        second: {
          ...fault(s.probability + tr(compact ? '% fail' : '% failure', '% 失败'), tr('Allocate', '分配'), {
            effect: 'error',
            rate: s.probability,
          }),
          blocked: injected && s.probability === 100,
        },
      })
    case 'jvm-latency':
      return flow(compact, {
        left: tr('CALLER', '调用方'),
        right: tr('INVENTORY JVM', '库存服务 JVM'),
        scope: 'shop.Stock',
        source: checkout,
        middle: {
          icon: 'server',
          name: tr('Inventory', servicesZh[2]),
          detail: tr('Java VM', 'Java 虚拟机'),
          selected: selecting,
        },
        target: { icon: 'method', name: 'Stock.lookup()', detail: tr('Java method', 'Java 方法') },
        first: { label: tr('Request', '请求') },
        second: fault(delay, tr('Invoke', '调用'), wait),
      })
    case 'host-delay':
      return flow(compact, {
        left: tr('HOST', '主机'),
        right: tr('NETWORK', '网络'),
        scope: tr('outbound traffic', '出站流量'),
        source: { ...checkout, detail: tr('physical host', '物理机'), selected: selecting },
        middle: { icon: 'switch', name: 'eth0', detail: tr('interface', '网卡') },
        target: { icon: 'db', name: tr('Inventory', servicesZh[2]), detail: '192.0.2.25' },
        first: { label: tr('Outbound', '出站') },
        second: fault(delay, tr('Request', '请求'), wait),
      })
    case 'remote-cluster':
      return flow(compact, {
        left: tr('CONTROL', '控制端'),
        right: 'SHOP-' + s.cluster.toUpperCase(),
        scope: tr('remote cluster', '远程集群'),
        source: { icon: 'controller', name: tr('Controller', '控制器'), detail: tr('local cluster', '本地集群') },
        middle: { ...checkout, detail: tr('source pod', '源 Pod'), selected: selecting },
        target: {
          icon: 'db',
          name: tr('Inventory', servicesZh[2]),
          detail: tr('target pod', '目标 Pod'),
          selected: selecting,
        },
        first: { label: 'NetworkChaos', quiet: point.time !== context.windows[0].start - 1 },
        second: fault(delay, tr('Stock lookup', '查询库存'), wait),
      })
    case 'aws-stop':
    case 'azure-stop':
    case 'gcp-stop': {
      const [cloud, instance] = {
        'aws-stop': ['AWS', 'EC2'],
        'azure-stop': ['Azure', 'Azure VM'],
        'gcp-stop': ['GCP', 'Compute Engine'],
      }[id]
      const unavailable = injected || point.phase === 'Restarting'
      return flow(compact, {
        left: tr('CALLER', '调用方'),
        right: cloud.toUpperCase(),
        scope: 'demo-shop',
        source: checkout,
        middle: {
          icon: 'server',
          name: instance,
          detail: point.tag ?? tr('Running', '运行中'),
          dim: injected,
          selected: selecting,
          tone: injected ? 'danger' : unavailable ? 'accent' : 'good',
        },
        target: {
          icon: 'db',
          name: tr('Inventory', servicesZh[2]),
          detail: unavailable ? tr('Unavailable', '不可用') : tr('Ready', '已就绪'),
          dim: unavailable,
        },
        first: {
          label: unavailable ? (injected ? tr('Stopped', '已停止') : tr('Booting', '启动中')) : tr('Request', '请求'),
          active: unavailable,
          blocked: injected,
          quiet: unavailable,
        },
        second: { label: unavailable ? tr('No endpoint', '无端点') : tr('Connected', '已连接'), quiet: unavailable },
      })
    }
  }
}
