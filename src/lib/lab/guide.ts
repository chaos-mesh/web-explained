import { lessonsZh } from '../i18n/lessons'
import { english, type Translate, servicesZh } from '../i18n/text'
import type { Lab } from './catalog'
import { pathIndex, services, targetIndex, type Field, type Settings } from './settings'
import type { Simulation } from './simulation'
import { baseLatency, oneShot, sampleTime, type Moment } from './timeline'

export type Stage = 'baseline' | 'selection' | 'injection' | 'removal' | 'recovery'
export type Step = Moment & { stage: Stage; fields: Field[] }
export type Entry = Moment & { tone?: 'active' | 'warning' | 'good' | 'problem' }

export function stamp(t: number) {
  return (
    Math.floor(t / 60)
      .toString()
      .padStart(2, '0') +
    ':' +
    (t % 60).toString().padStart(2, '0')
  )
}

function fieldStage(key: Field): Stage {
  if (key === 'timeout' || key === 'replicas') return 'baseline'
  if (key === 'link' || key === 'service' || key === 'cluster' || key === 'path') return 'selection'
  return 'injection'
}

function delayText(s: Settings, tr: Translate) {
  const path = pathIndex(s.link)
  const from = services[path],
    to = services[path + 1]
  const which =
    s.direction === 'both'
      ? 'traffic between ' + from + ' and ' + to
      : s.direction === 'to'
        ? 'requests from ' + from + ' to ' + to
        : 'replies from ' + to + ' to ' + from
  const source = servicesZh[path],
    destination = servicesZh[path + 1]
  const traffic =
    s.direction === 'both'
      ? `${source}和${destination}之间的双向流量`
      : s.direction === 'to'
        ? `${source}发往${destination}的请求`
        : `${destination}返回${source}的响应`
  return tr(`Slow ${which} for ${s.duration} seconds.`, `延迟${traffic}，持续 ${s.duration} 秒。`)
}

// The five teaching steps stay stable while a schedule, workflow or check may emit many events.
export function guideFor(lab: Lab, s: Settings, sim: Simulation, tr: Translate = english): Step[] {
  const first = sim.windows[0]
  const last = sim.windows[sim.windows.length - 1]
  const selection = sim.events.find((e) => e.targets)!
  const injection = sim.events.find((e) => e.time === first.start)!
  const removal = sim.events.find((e) => e.time === last.end)!
  const instant = oneShot(lab.id)
  const scheduled = lab.section === 'Schedules'
  const fieldsFor = (stage: Stage) => lab.fields.filter((k) => fieldStage(k) === stage)
  const index = targetIndex(s.service)
  const all = s.mode === 'all'
  const baseline =
    lab.id === 'pod-kill'
      ? tr(
          s.replicas === 1
            ? `${services[index]} has one replica. What happens to orders when that pod is deleted?`
            : `${services[index]} has ${s.replicas} replicas. Will orders still go through if ${all ? 'all pods are' : 'a pod is'} deleted?`,
          s.replicas === 1
            ? `${servicesZh[index]}只有一个副本。删除这个 Pod 后，订单还能完成吗？`
            : `${servicesZh[index]}有 ${s.replicas} 个副本。删除${all ? '全部' : '一个'} Pod 后，订单还能完成吗？`,
        )
      : sim.events[0].detail
  return [
    { ...sim.events[0], detail: baseline, stage: 'baseline', fields: fieldsFor('baseline') },
    {
      ...selection,
      title: lab.section === 'Workflows' ? 'Workflow targets' : 'Select targets',
      stage: 'selection',
      fields: fieldsFor('selection'),
    },
    {
      ...injection,
      stage: 'injection',
      fields: fieldsFor('injection'),
      title: scheduled
        ? 'Scheduled runs'
        : lab.id === 'workflow'
          ? 'Run branches'
          : lab.id === 'status-check'
            ? 'Monitor responses'
            : lab.id === 'network-delay'
              ? 'Inject delay'
              : injection.title === 'Fault injected'
                ? 'Inject fault'
                : injection.title,
      detail: scheduled
        ? tr(
            'Every ' +
              s.interval +
              ' seconds, start a new ' +
              (lab.id === 'schedule' ? 'PodChaos.' : 'five-second NetworkChaos.') +
              ' The timeline shows two runs.',
            `每隔 ${s.interval} 秒启动一个${lab.id === 'schedule' ? ' PodChaos 实验' : '持续 5 秒的 NetworkChaos 实验'}。时间轴显示两轮执行过程。`,
          )
        : lab.id === 'network-delay'
          ? delayText(s, tr)
          : injection.detail,
    },
    {
      ...removal,
      stage: 'removal',
      fields: [],
      title: instant ? 'Restore capacity' : removal.title === 'Fault removed' ? 'Remove fault' : removal.title,
    },
    {
      time: sim.total,
      title: scheduled ? 'Preview ends' : 'Verify recovery',
      stage: 'recovery',
      fields: [],
      detail: sim.events[sim.events.length - 1].detail + tr(' ', '') + tr(lab.tryIt, lessonsZh[lab.id].tryIt),
    },
  ]
}

// Describe each event once per simulation. Seeking only changes the visible prefix.
export function eventLog(lab: Lab, s: Settings, sim: Simulation, tr: Translate = english) {
  const entries: Entry[] = sim.events.map((e) => {
    if (e.time === 0)
      return {
        ...e,
        title: 'Baseline established',
        detail: tr('Orders complete in ' + baseLatency + ' ms.', `订单耗时 ${baseLatency} ms。`),
      }
    if (e.targets) {
      const arrow = s.direction === 'both' ? ' ↔ ' : s.direction === 'from' ? ' ← ' : ' → '
      return {
        ...e,
        title: 'Targets selected',
        detail: e.targets.map((i) => tr(services[i], servicesZh[i])).join(arrow),
      }
    }
    if (lab.id === 'network-delay' && e.time === sim.windows[0].start) {
      const what =
        s.direction === 'both' ? 'in each direction' : s.direction === 'from' ? 'to each reply' : 'to each request'
      return {
        ...e,
        title: 'Delay injected',
        detail: tr(
          'Added ' + s.latency + ' ms ' + what + '.',
          `${s.direction === 'both' ? '请求和响应各' : s.direction === 'from' ? '每个响应' : '每个请求'}增加 ${s.latency} ms 延迟。`,
        ),
        tone: 'warning',
      }
    }
    if (e.title === 'HTTP 504' || e.title === 'Workflow aborted' || e.title.includes('failed'))
      return { ...e, tone: 'problem' }
    if (e.time === sim.total || e.title === 'Workload ready') return { ...e, tone: 'good' }
    if (sim.windows.some((w) => w.start === e.time))
      return { ...e, tone: sim.samples[e.time].delayed ? 'warning' : 'active' }
    return e
  })
  // Record one representative request per window. Seeking never manufactures future results.
  for (const window of sim.windows) {
    const t = sampleTime(window)
    if (entries.some((e) => e.time === t)) continue
    const point = sim.samples[t]
    const ok = point.success === 100
    const timedOut = !point.success && point.latency === s.timeout
    const status = ok
      ? '200 OK'
      : point.success
        ? tr(point.success + '% successful', `成功率 ${point.success}%`)
        : timedOut
          ? tr('Timeout', '超时')
          : tr('Failed', '失败')
    entries.push({
      time: t,
      title: ok ? 'Request completed' : point.success ? 'Requests sampled' : 'Request failed',
      detail: status + ' · ' + point.latency + ' ms',
      tone: ok ? 'good' : 'problem',
    })
  }
  entries.sort((a, b) => a.time - b.time)
  return (time: number) => entries.filter((entry) => entry.time <= time)
}
