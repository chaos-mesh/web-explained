import { english, servicesZh, type Translate } from '../i18n/text'
import type { Experiment } from './catalog'
import { pathIndex, services, targetIndex, type Settings } from './settings'
import { baseLatency, oneShot, plan, type Window } from './timeline'

export type LinkEffect = 'delay' | 'partition' | 'loss' | 'duplicate' | 'corrupt' | 'bandwidth' | 'netem'
type Mark = {
  label: string
  direction: string
  effect: LinkEffect
  blocked: boolean
  rate?: number
  delay?: number
}
export type Sample = {
  time: number
  phase: 'Baseline' | 'Injected' | 'Restarting' | 'Recovered'
  latency: number
  delayed: boolean
  success: number
  ready: number
  links: Map<number, Mark>
  tag?: string
  detail: string
}

function round(num: number) {
  return Math.round(num * 10) / 10
}

function sample(id: Experiment, s: Settings, time: number, windows: Window[], tr: Translate): Sample {
  const live = windows.filter((w) => time >= w.start && time < w.ready)
  const recovering = live.some((w) => time >= w.end)
  const phase = !live.length
    ? time < windows[0].start
      ? 'Baseline'
      : 'Recovered'
    : recovering
      ? 'Restarting'
      : 'Injected'
  const point: Sample = {
    time,
    phase,
    latency: baseLatency,
    delayed: false,
    success: 100,
    ready: s.replicas,
    links: new Map(),
    detail:
      phase === 'Baseline'
        ? tr('All services are healthy. One round trip takes 40 ms.', '所有服务运行正常。一次请求往返耗时 40 ms。')
        : tr('Traffic is back to normal. All services are ready.', '流量恢复正常，所有服务均已就绪。'),
  }
  if (!live.length) return point

  const target = targetIndex(s.service)
  const path = pathIndex(s.link)
  const legs = s.direction === 'both' ? 2 : 1
  const slow = (ms: number, fraction = 1) => {
    // An applied delay and its outcome are distinct. A slow request can still succeed.
    point.delayed = true
    const trip = baseLatency + ms
    // Timeouts cap the client wait, even when the reply would arrive later.
    point.latency = round(baseLatency + fraction * (Math.min(s.timeout, trip) - baseLatency))
    if (trip > s.timeout) point.success = round(100 * (1 - fraction))
    return trip > s.timeout
      ? tr(
          'The round trip would take ' + trip + ' ms. The caller gives up at ' + s.timeout + ' ms.',
          `请求往返需要 ${trip} ms，调用方等到 ${s.timeout} ms 就超时了。`,
        )
      : tr(
          'The round trip takes ' + trip + ' ms, within the ' + s.timeout + ' ms timeout.',
          `请求往返耗时 ${trip} ms，未超过 ${s.timeout} ms 的超时限制。`,
        )
  }
  function link(index: number, label: string, options: Partial<Omit<Mark, 'label' | 'blocked'>> = {}) {
    const { direction = 'to', effect = 'delay', rate } = options
    const delay = effect === 'delay' || effect === 'netem' ? s.latency : options.delay
    const blocked = effect === 'partition' || (rate === 100 && effect !== 'duplicate')
    point.links.set(index, { label, direction, effect, blocked, rate, delay })
  }
  function fail(percent = 100, wait = baseLatency) {
    point.success = round(100 - percent)
    point.latency = round(baseLatency + ((wait - baseLatency) * percent) / 100)
  }
  switch (id) {
    case 'scheduled-delay':
    case 'network-delay': {
      link(path, '+' + s.latency + ' ms', { direction: s.direction })
      const leg =
        s.direction === 'both' ? 'Both directions add ' : s.direction === 'to' ? 'The request adds ' : 'The reply adds '
      point.detail =
        tr(
          leg + s.latency + ' ms' + (legs === 2 ? ' each. ' : '. '),
          `${s.direction === 'both' ? '请求和响应各' : s.direction === 'to' ? '请求' : '响应'}增加 ${s.latency} ms 延迟。`,
        ) + slow(s.latency * legs)
      break
    }
    case 'network-corrupt':
    case 'network-loss': {
      const corrupt = id === 'network-corrupt'
      const rate = corrupt ? s.corrupt : s.loss
      link(path, rate + (corrupt ? tr('% corrupt', '% 损坏') : tr('% loss', '% 丢包')), {
        direction: s.direction,
        effect: corrupt ? 'corrupt' : 'loss',
        rate,
      })
      const success = (1 - rate / 100) ** legs
      fail(100 * (1 - success), s.timeout)
      point.detail =
        (corrupt
          ? tr(
              'A bit flips in transit. The receiver detects the change and drops the packet. ',
              '传输途中有一个比特翻转，接收方校验失败后丢弃这个包。',
            )
          : tr('A lost packet never reaches the receiver. ', '数据包在途中丢失，接收方没有收到它。')) +
        tr(
          'With independent failures and no retries, ' + point.success + '% of orders succeed.',
          `假设各次故障相互独立且没有重试，订单成功率为 ${point.success}%。`,
        )
      break
    }
    case 'network-duplicate': {
      link(path, s.duplicate + tr('% copied', '% 重复'), {
        direction: s.direction,
        effect: 'duplicate',
        rate: s.duplicate,
      })
      const packets = 200 + s.duplicate * legs
      point.detail = tr(
        'For 100 orders, the link carries ' + packets + ' packets on average. TCP discards the extra copies.',
        `每 100 笔订单平均传输 ${packets} 个数据包。TCP 会丢弃重复的数据包。`,
      )
      break
    }
    case 'network-bandwidth': {
      // Steady-state shaping, ignoring the initial burst. The 80 kB body is 640 kilobits.
      const transfer = round(640 / s.bandwidth)
      link(path, s.bandwidth + ' Mbit/s', { effect: 'bandwidth', delay: transfer })
      point.detail =
        tr(
          'Transferring 80 kB adds ' + transfer + ' ms at this rate. ',
          `按当前带宽，传输 80 kB 数据会增加 ${transfer} ms 耗时。`,
        ) + slow(transfer)
      break
    }
    case 'network-netem': {
      link(path, s.loss + tr('% loss', '% 丢包'), { effect: 'netem', rate: s.loss })
      point.delayed = s.loss < 100
      const delivered = baseLatency + s.latency
      // A dropped packet consumes the full timeout. A surviving packet pays the delay.
      fail(delivered > s.timeout ? 100 : s.loss, s.timeout)
      if (point.success) point.latency = round(delivered * (1 - s.loss / 100) + (s.timeout * s.loss) / 100)
      point.detail =
        tr('Dropped requests time out at ' + s.timeout + ' ms. ', `丢失的请求会在 ${s.timeout} ms 后超时。`) +
        (delivered > s.timeout
          ? tr('Even surviving requests miss the deadline.', '即使请求成功送达，响应也会超时。')
          : tr(
              'Surviving requests take ' + delivered + ' ms. The chart shows the average.',
              `成功送达的请求耗时 ${delivered} ms。图表显示的是平均等待时间。`,
            ))
      break
    }
    case 'network-partition':
      link(path, tr('Partition', '阻断'), { direction: s.direction, effect: 'partition' })
      fail(100, s.timeout)
      point.detail =
        (s.direction === 'from'
          ? tr('Replies cannot return. ', '响应无法返回。')
          : tr('Requests cannot reach ' + services[path + 1] + '. ', `请求无法到达${servicesZh[path + 1]}。`)) +
        tr('The caller waits ' + s.timeout + ' ms before timing out.', `调用方等待 ${s.timeout} ms 后超时。`)
      break
    case 'pod-kill':
    case 'container-kill':
    case 'pod-failure':
    case 'schedule': {
      point.ready = s.mode === 'all' ? 0 : s.replicas - 1
      if (!point.ready) fail(100, 5)
      const what = oneShot(id)
        ? id === 'container-kill'
          ? tr('The kubelet restarts the container. ', 'kubelet 重启容器。')
          : tr(
              'Kubernetes replaces the deleted pod' + (s.mode === 'all' && s.replicas > 1 ? 's. ' : '. '),
              'Kubernetes 创建新 Pod，替换已删除的 Pod。',
            )
        : recovering
          ? tr('The fault is gone. Readiness probes are still pending. ', '故障已移除，Pod 仍在等待通过就绪探针检查。')
          : tr('Selected pods are unavailable. ', '选中的 Pod 暂时不可用。')
      point.detail =
        what +
        (point.ready
          ? tr('Ready replicas handle the remaining traffic.', '其余就绪的副本接手了流量。')
          : tr('No ready endpoint remains. The service fails fast.', '没有可用的服务端点，请求立即失败。'))
      break
    }
    case 'http-abort':
    case 'http-delay':
      if (s.path !== '/orders') {
        point.detail = tr(
          'GET /orders does not match /health. The proxy passes the response through unchanged.',
          'GET /orders 与 /health 不匹配，代理直接转发原始响应。',
        )
      } else if (id === 'http-abort') {
        point.tag = tr('Aborted', '已中断')
        fail()
        point.detail = tr(
          'Checkout closes the connection before the caller receives an HTTP response.',
          '结账服务在调用方收到 HTTP 响应前关闭了连接。',
        )
      } else {
        point.tag = '+' + s.latency + ' ms'
        point.detail = tr('The proxy delays the /orders response. ', '代理延迟了 /orders 的响应。') + slow(s.latency)
      }
      break
    case 'dns-error':
    case 'dns-random': {
      const random = id === 'dns-random'
      fail(100, random ? s.timeout : 5)
      point.detail =
        tr(
          services[target - 1] + ' looks up ' + services[target] + '. ',
          `${servicesZh[target - 1]}查询${servicesZh[target]}的地址。`,
        ) +
        (random
          ? tr('The reply points to an unreachable host.', '返回的地址指向一台无法访问的主机。')
          : tr('Resolution fails before the connection opens.', '建立连接前，域名解析就已失败。'))
      break
    }
    case 'stress-cpu': {
      const extra = Math.round((20 * s.cpu) / Math.max(1, 100 - s.cpu))
      point.detail =
        tr(
          'CPU contention adds about ' + extra + ' ms of queueing in the single-core model. ',
          `在单核模型中，CPU 争用会增加约 ${extra} ms 的排队时间。`,
        ) + slow(extra)
      break
    }
    case 'stress-memory': {
      const used = 64 + s.size
      point.detail =
        used > 256
          ? tr(
              'The allocation exceeds the 256 MiB limit. This model assumes the stress worker is killed and the store stays up.',
              '申请的内存超过 256 MiB 上限。这里假设系统终止了压测进程，商城仍正常运行。',
            )
          : tr(
              'The app and worker use ' + used + ' of 256 MiB. All requests still succeed.',
              `应用和压测进程共使用 ${used} MiB 内存，未超出 256 MiB 上限。所有请求仍能成功。`,
            )
      break
    }
    case 'io-fault':
      fail(s.percent)
      point.detail = tr(
        s.percent + '% of reads return EIO. Orders that need those reads fail.',
        `${s.percent}% 的读操作返回 EIO 错误。依赖这些读操作的订单会失败。`,
      )
      break
    case 'io-latency':
      point.detail =
        tr(s.percent + '% of reads slow down. ', `${s.percent}% 的读操作变慢。`) + slow(s.latency, s.percent / 100)
      break
    case 'time-skew':
      if (s.skew >= 60) fail(100, 10)
      point.detail = tr(
        services[target] +
          ' sees a token with ' +
          (s.skew >= 60 ? 'no time remaining and rejects it.' : 60 - s.skew + ' seconds left and accepts it.'),
        `${servicesZh[target]}${s.skew >= 60 ? '判断令牌已过期，拒绝请求。' : `判断令牌还有 ${60 - s.skew} 秒有效期，接受请求。`}`,
      )
      break
    case 'jvm-latency':
      point.detail =
        tr('Stock.lookup() pauses before returning. ', 'Stock.lookup() 在返回前暂停了一段时间。') + slow(s.latency)
      break
    case 'block-delay':
      point.detail = tr('The two block reads run sequentially. ', '两次块设备读取操作依次执行。') + slow(s.latency * 2)
      break
    case 'kernel-failure':
      fail(s.probability)
      point.detail = tr(
        'The simulated read path fails its allocation in ' + s.probability + '% of operations.',
        `在模拟的读操作中，有 ${s.probability}% 会因内存分配失败而出错。`,
      )
      break
    case 'host-delay':
    case 'remote-cluster':
    case 'workflow':
    case 'status-check':
      for (const w of live) {
        if (w.link !== undefined) link(w.link, '+' + s.latency + ' ms')
      }
      point.detail =
        (id === 'remote-cluster'
          ? tr('Only shop-' + s.cluster + ' is affected. ', `仅 shop-${s.cluster} 集群受到影响。`)
          : id === 'status-check'
            ? tr('The monitor checks GET /orders. ', '探针检查 GET /orders。')
            : '') + slow(s.latency * live.length)
      break
    case 'aws-stop':
    case 'azure-stop':
    case 'gcp-stop':
      point.tag = recovering ? tr('Booting', '启动中') : tr('Offline', '已离线')
      fail(100, 10)
      point.detail = recovering
        ? tr(
            'The instance is back online. Inventory still needs to pass its readiness check.',
            '实例已重新上线，库存服务仍需通过就绪检查。',
          )
        : tr(
            'The only Inventory instance is offline. The gateway returns a service error.',
            '唯一的库存服务实例已离线，网关返回服务错误。',
          )
      break
    default:
      id satisfies never
  }
  return point
}

export function simulate(id: Experiment, settings: Settings, tr: Translate = english) {
  const timeline = plan(id, settings, tr)
  const samples = Array.from({ length: timeline.total + 1 }, (_, t) => sample(id, settings, t, timeline.windows, tr))
  return { ...timeline, samples }
}
export type Simulation = ReturnType<typeof simulate>
