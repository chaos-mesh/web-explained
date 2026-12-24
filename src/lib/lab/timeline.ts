import type { MomentTitle } from '../i18n/moments'
import { english, type Translate, servicesZh } from '../i18n/text'
import { targetIndex, type Settings } from './settings'
import type { Experiment } from './catalog'
import { burstSeconds } from './schedules'
import { selection } from './selection'

export type Moment = { time: number; title: MomentTitle; detail: string; targets?: number[] }
export type Window = { start: number; end: number; ready: number; link?: number }
type Timeline = { windows: Window[]; events: Moment[]; total: number; preview: number }

export const baseLatency = 40

export function oneShot(id: Experiment) {
  return id === 'pod-kill' || id === 'container-kill' || id === 'schedule'
}

export function sampleTime(window: Window) {
  return window.start + Math.min(5, Math.floor((window.end - window.start) / 2))
}

export function abortsWorkflow(s: Settings) {
  return s.abort === 'yes' && baseLatency + s.latency > s.timeout
}

function injectionDetail(id: Experiment, s: Settings, tr: Translate) {
  switch (id) {
    case 'network-loss':
      return tr('Drop ' + s.loss + '% of matching packets.', `丢弃 ${s.loss}% 的匹配数据包。`)
    case 'network-corrupt':
      return tr('Corrupt ' + s.corrupt + '% of packets.', `损坏 ${s.corrupt}% 的数据包。`)
    case 'network-duplicate':
      return tr('Duplicate ' + s.duplicate + '% of packets.', `复制 ${s.duplicate}% 的数据包。`)
    case 'network-bandwidth':
      return tr(
        'Cap request traffic at ' + s.bandwidth + ' Mbit/s for ' + s.duration + ' seconds.',
        `将请求带宽限制为 ${s.bandwidth} Mbit/s，持续 ${s.duration} 秒。`,
      )
    case 'network-netem':
      return tr(
        'Drop ' + s.loss + '% of requests and delay the rest by ' + s.latency + ' ms.',
        `丢弃 ${s.loss}% 的请求，其余请求延迟 ${s.latency} ms。`,
      )
    case 'network-partition':
      return tr('Block matching traffic for ' + s.duration + ' seconds.', `阻断匹配的流量，持续 ${s.duration} 秒。`)
    default:
      return tr('The rule takes effect for ' + s.duration + ' seconds.', `规则生效 ${s.duration} 秒。`)
  }
}

// Times are virtual seconds. Each effect is active on [start, end).
export function plan(id: Experiment, s: Settings, tr: Translate = english): Timeline {
  const windows: Window[] = []
  const events: Moment[] = []
  const log = (time: number, title: MomentTitle, detail: string) => events.push({ time, title, detail })
  const add = (start: number, length: number, lag = 0, link?: number) => {
    const end = start + length
    windows.push({ start, end, ready: end + lag, link })
    return end
  }
  const service = s.service === 'checkout' ? 'Checkout' : 'Inventory'
  const start = 5
  log(0, 'Baseline', tr('Requests pass through the three services in 40 ms.', '请求经过三个服务，一次往返耗时 40 ms。'))
  events.push({ time: 2, title: 'Target selection', ...selection(id, s, tr) })
  if (oneShot(id)) {
    const container = id === 'container-kill'
    const starts = id === 'schedule' ? [s.interval, 2 * s.interval] : [start]
    const replicas = s.mode === 'one' ? 1 : s.replicas
    const affected = replicas + ' ' + service + ' ' + (container ? 'container' : 'pod') + (replicas === 1 ? '' : 's')
    const affectedZh = `${servicesZh[targetIndex(s.service)]}的 ${replicas} 个${container ? '容器' : ' Pod'}`
    for (const t of starts) {
      log(
        t,
        container
          ? replicas === 1
            ? 'Container killed'
            : 'Containers killed'
          : replicas === 1
            ? 'Pod deleted'
            : 'Pods deleted',
        tr(
          (id === 'schedule' ? 'PodChaos stops ' : 'The one-shot action stops ') + affected + '.',
          `${id === 'schedule' ? 'PodChaos' : '这次操作'}${container ? '终止' : '删除'}了${affectedZh}。`,
        ),
      )
      log(
        t + 1,
        container ? 'Container restarting' : 'Replacement requested',
        container
          ? tr('The kubelet restarts the container in the existing pod.', 'kubelet 在原 Pod 中重启容器。')
          : tr(
              'ReplicaSet creates ' + affected + '.',
              `ReplicaSet 为${servicesZh[targetIndex(s.service)]}新建 ${replicas} 个 Pod。`,
            ),
      )
      const end = add(t, container ? 4 : 7)
      log(
        end,
        'Workload ready',
        container
          ? tr('The restarted container passes its readiness probe.', '重启后的容器通过了就绪探针检查。')
          : tr('New pods join the service with new identities.', '新的 Pod 以新的身份加入服务。'),
      )
    }
  } else if (id === 'scheduled-delay') {
    for (const t of [s.interval, 2 * s.interval]) {
      log(
        t,
        'Scheduled delay',
        tr(
          'The schedule creates a NetworkChaos for ' + burstSeconds + ' seconds.',
          `定时任务创建了一个持续 ${burstSeconds} 秒的 NetworkChaos 实验。`,
        ),
      )
      const end = add(t, burstSeconds)
      log(end, 'Delay removed', tr('The link recovers. The schedule stays active.', '链路已恢复，定时任务仍在运行。'))
    }
  } else if (id === 'workflow') {
    const parallel = s.execution === 'Parallel'
    const end = add(start, s.duration, 0, 0)
    const finished = add(parallel ? start : end, s.duration, 0, 1)
    log(
      start,
      parallel ? 'Both branches start' : 'First branch starts',
      parallel
        ? tr('The workflow delays requests on both links.', '工作流同时延迟两条链路上的请求。')
        : tr('The workflow delays Storefront requests to Checkout.', '工作流延迟从商城前台发往结账服务的请求。'),
    )
    if (!parallel)
      log(
        end,
        'Next branch starts',
        tr(
          'The first link recovers. The delay moves to Checkout requests to Inventory.',
          '第一条链路恢复，接下来延迟从结账服务发往库存服务的请求。',
        ),
      )
    log(finished, 'Workflow complete', tr('Both network rules have been removed.', '两条网络规则均已移除。'))
  } else if (id === 'status-check') {
    const fails = baseLatency + s.latency > s.timeout
    const abort = abortsWorkflow(s)
    const end = add(start, abort ? s.threshold : s.duration, 0, 0)
    log(
      start,
      'Workflow starts',
      tr('The network delay and continuous HTTP check start in parallel.', '网络延迟和持续 HTTP 检查同时开始。'),
    )
    if (fails) {
      for (let i = 1; i <= s.threshold; i++) {
        const reached = i === s.threshold
        const atDeadline = i === s.duration
        const outcome = abort
          ? tr(' The network rule is removed.', '网络规则已移除。')
          : atDeadline
            ? tr(' The delay ends at the same time.', '延迟也在此时结束。')
            : tr(' The delay continues until its deadline.', '延迟将持续到截止时间。')
        log(
          start + i,
          reached
            ? abort
              ? 'Workflow aborted'
              : atDeadline
                ? 'Check failed at deadline'
                : 'Check failed'
            : 'HTTP 504',
          tr('The store timed out. ', '商城请求超时。') +
            (s.threshold === 1
              ? tr('One failure is enough.', '一次失败就会触发阈值。')
              : tr(
                  i + ' of ' + s.threshold + ' consecutive failures.',
                  `已连续失败 ${i} 次，阈值为 ${s.threshold} 次。`,
                )) +
            (reached ? outcome : ''),
        )
      }
    } else
      log(
        start + 1,
        'HTTP 200',
        tr(
          'The store responds within its timeout. The check continues every second.',
          '商城在超时前返回响应，检查仍会每秒执行一次。',
        ),
      )
    if (!abort && (!fails || s.threshold < s.duration))
      log(
        end,
        'Deadline reached',
        tr('The delay ends at the workflow node deadline.', '工作流节点到达截止时间，延迟结束。'),
      )
  } else {
    const cloud = id === 'aws-stop' || id === 'azure-stop' || id === 'gcp-stop'
    const lag = cloud ? 4 : id === 'pod-failure' ? 2 : 0
    const end = add(start, s.duration, lag)
    if (id === 'remote-cluster')
      log(
        start - 1,
        'Experiment dispatched',
        tr(
          'The controller sends NetworkChaos to shop-' + s.cluster + '.',
          `控制器将 NetworkChaos 下发到 shop-${s.cluster}。`,
        ),
      )
    log(
      start,
      cloud ? 'Instance stopped' : 'Fault injected',
      cloud ? tr('Inventory goes offline.', '库存服务下线。') : injectionDetail(id, s, tr),
    )
    if (lag) {
      log(
        end,
        cloud ? 'Instance starting' : 'Fault removed',
        cloud
          ? tr('The instance is starting up and cannot serve requests yet.', '实例正在启动，暂时无法处理请求。')
          : tr(
              'The affected pods must pass their readiness checks before serving traffic again.',
              '受影响的 Pod 通过就绪检查后才能重新接收请求。',
            ),
      )
      log(end + lag, 'Workload ready', tr('All endpoints are available again.', '所有服务端点均已恢复可用。'))
    } else
      log(
        end,
        'Fault removed',
        tr('The deadline expires. New requests follow the original path.', '故障已到期，新请求重新走原来的路径。'),
      )
  }
  const recurring = id === 'schedule' || id === 'scheduled-delay'
  const recoveryEnd = windows[windows.length - 1].ready + 5
  // The last sample is inclusive. Stop before a third scheduled run would start.
  const total = recurring ? Math.min(recoveryEnd, 3 * s.interval - 1) : recoveryEnd
  const preview = sampleTime(windows[0])
  log(
    total,
    recurring ? 'Preview ends' : 'Recovery verified',
    recurring
      ? tr(
          'The real schedule would keep running. This preview covers two runs.',
          '实际的定时任务会继续运行。这里仅预览两轮。',
        )
      : tr('Requests meet the original 40 ms baseline again.', '请求耗时恢复到最初的 40 ms。'),
  )
  return { windows, events, total, preview }
}
