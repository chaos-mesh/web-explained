import { english, servicesZh } from '../i18n/text'
import { services, targetIndex } from '../lab/settings'
import { box, node, wire, type Device, type Context, type Scene, type Connection } from './model'

export function workload({ id, settings: s, point, compact, selecting, windows, tr = english }: Context): Scene {
  const count = s.replicas
  const restart = id === 'container-kill'
  const failure = id === 'pod-failure'
  const timed = id === 'schedule'
  const run = windows.filter((w) => point.time >= w.start).length
  const down = point.ready !== count
  const deleting = down && !failure && point.time === windows[run - 1].start
  const controller: Device = {
    icon: restart ? 'server' : failure ? 'switch' : 'controller',
    name: restart ? 'Kubelet' : failure ? 'Service' : 'ReplicaSet',
    detail: failure
      ? point.ready + tr(' ready', ' 就绪')
      : restart
        ? tr('same pod', '原 Pod')
        : count + tr(count === 1 ? ' replica' : ' replicas', ' 个副本'),
  }
  const scope = restart ? tr('NODE', '节点') : failure ? tr('ENDPOINTS', '服务端点') : tr('CONTROL PLANE', '控制平面')
  const summary = point.ready + ' / ' + count + tr(' ready', ' 就绪')
  const title = timed ? tr('RUN ', '已执行 ') + run + ' / 2' : tr('PODS', 'Pod')
  const scene: Scene = {
    boxes: compact
      ? [
          box(
            5,
            60,
            112,
            185,
            timed
              ? tr('SCHEDULE', '定时调度')
              : restart
                ? tr('NODE', '节点')
                : failure
                  ? tr('SERVICE', '服务')
                  : tr('CONTROL', '控制端'),
            '',
            true,
          ),
          box(224, 6, 194, 294, title, '', false, summary),
        ]
      : [
          box(
            20,
            57,
            192,
            222,
            timed ? tr('SCHEDULE', '定时调度') : scope,
            timed ? tr('every ' + s.interval + 's', `每 ${s.interval} 秒`) : '',
            true,
          ),
          box(374, 15, 455, 314, title, 'app=' + s.service, false, summary),
        ],
    links: [],
    nodes: [compact ? node(61, 145, 78, 206, controller) : node(116, 164, 121, 244, controller)],
  }

  for (let i = 0; i < count; i++) {
    const last = i === count - 1
    const affected = last || s.mode === 'all'
    const offline = affected && down
    // A killed container stays inside the original pod. Only a replacement gets a new name.
    const generation = affected && !failure && !restart ? run - Number(deleting) : 0
    const number = i + generation * (s.mode === 'all' ? count : 1)
    const state = !offline
      ? tr('Ready', '已就绪')
      : deleting
        ? restart
          ? tr('Stopped', '已停止')
          : tr('Deleted', '已删除')
        : failure
          ? point.phase === 'Restarting'
            ? tr('Probing', '探测中')
            : tr('Not ready', '未就绪')
          : restart
            ? tr('Restarting', '重启中')
            : tr('Starting', '启动中')
    const pod: Device = {
      icon: 'pod',
      name: s.service + '-' + String.fromCharCode(97 + number),
      detail: state,
      dim: offline && (deleting || failure),
      tone: !offline ? 'good' : deleting || (failure && point.phase !== 'Restarting') ? 'danger' : 'accent',
      selected: selecting && affected,
    }
    const action = deleting
      ? restart
        ? tr(compact ? 'stop' : 'kill container', compact ? '终止' : '终止容器')
        : tr(compact ? 'delete' : 'delete pod', compact ? '删除' : '删除 Pod')
      : failure
        ? point.phase === 'Restarting'
          ? tr('probe', '探测')
          : tr(compact ? 'offline' : 'unavailable', '不可用')
        : restart
          ? tr('restart', '重启')
          : tr(compact ? 'create' : 'create pod', compact ? '新建' : '新建 Pod')
    const link: Connection = {
      label: last && offline ? action : undefined,
      active: offline,
      blocked: offline && (deleting || failure),
      quiet: !offline,
    }
    if (last) {
      const x = compact ? (count === 1 ? 321 : 366) : count === 1 ? 599 : 699
      scene.nodes.push(compact ? node(x, 150, 61, 202, pod) : node(x, 164, 90, 232, pod))
      scene.links.push(
        compact ? wire(93, 150, x - 22, 150, link, 170.5, 150) : wire(168, 164, x - 32, 164, link, 293, 164),
      )
    } else {
      const y = compact ? (i === 0 ? 66 : 218) : i === 0 ? 79 : 225
      scene.nodes.push(compact ? node(274, y, 51, y + 46, pod) : node(490, y, 66, y + 55, pod))
      scene.links.push(
        compact ? wire(87, i === 0 ? 123 : 171, 255, y, link) : wire(160, i === 0 ? 151 : 178, 466, y, link),
      )
    }
  }
  return scene
}

export function stress({ id, settings: s, point, compact, selecting, tr = english }: Context): Scene {
  const running = point.phase === 'Injected'
  const memory = id === 'stress-memory'
  const killed = memory && running && 64 + s.size > 256
  const load = running && !killed ? (memory ? s.size : s.cpu) : 0
  const app: Device = {
    icon: 'server',
    name: tr(services[targetIndex(s.service)], servicesZh[targetIndex(s.service)]),
    detail: tr('application', '应用'),
    selected: selecting,
  }
  const worker: Device = {
    icon: 'monitor',
    name: tr('Stress worker', '压测进程'),
    detail: killed ? tr('OOM killed', '因 OOM 终止') : running ? tr('1 worker', '运行中') : tr('idle', '空闲'),
    dim: !running || killed,
    tone: killed ? 'danger' : undefined,
  }
  const device: Device = memory
    ? { icon: 'ram', name: tr('Memory', '内存'), detail: tr('256 MiB limit', '上限 256 MiB'), fill: (64 + load) / 256 }
    : { icon: 'chip', name: 'CPU', detail: '1 vCPU', fill: load / 100 }
  const usage: Connection = { label: memory ? '64 MiB' : 100 - load + tr(compact ? '% free' : '% available', '% 可用') }
  const work: Connection = {
    active: running,
    blocked: killed,
    quiet: !running,
    label: running ? (memory ? s.size + ' MiB' : s.cpu + tr('% load', '% 负载')) : tr('idle', '空闲'),
  }
  const title = memory ? tr('MEMORY', '内存') : tr('NODE', '节点')
  if (compact)
    return {
      boxes: [box(6, 6, 148, 294, tr('CONTAINER', '容器'), '', true), box(268, 40, 150, 228, title)],
      links: [wire(104, 74, 300, 121, usage, 211, 100), wire(101, 216, 303, 149, work, 211, 180)],
      nodes: [node(80, 73, 68, 127, app), node(80, 222, 68, 269, worker), node(343, 133, 100, 197, device)],
    }
  return {
    boxes: [
      box(29, 14, 285, 320, tr('CONTAINER', '容器'), s.service, true),
      box(523, 39, 293, 270, title, memory ? 'cgroup' : tr('shared core', '共享核心')),
    ],
    links: [wire(201, 95, 610, 132, usage), wire(198, 231, 608, 159, work)],
    nodes: [node(171, 88, 74, 147, app), node(171, 234, 74, 283, worker), node(670, 146, 144, 230, device)],
  }
}
