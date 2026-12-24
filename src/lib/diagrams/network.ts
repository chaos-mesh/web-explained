import { abortsWorkflow } from '../lab/timeline'
import { english, servicesZh } from '../i18n/text'
import { services, pathIndex } from '../lab/settings'
import { badgeHeight, box, node, wire, type Device, type Context, type Scene, type Connection } from './model'

export function network({ id, settings: s, point, selecting, compact, windows, tr = english }: Context): Scene {
  const workflow = id === 'workflow'
  const probe = id === 'status-check'
  const schedule = id === 'scheduled-delay'
  const path = probe ? 0 : pathIndex(s.link)
  const run = windows.filter((w) => point.time >= w.start).length
  const group = workflow ? tr('WORKFLOW', '工作流') : schedule ? tr('SCHEDULE', '定时调度') : 'KUBERNETES'
  const subtitle = workflow
    ? tr(s.execution, s.execution === 'Serial' ? '串行' : '并行')
    : schedule
      ? tr('run ' + run + ' / 2', '已执行 ' + run + ' / 2')
      : tr('3 services', '3 个服务')

  const checked = point.phase === 'Injected' && point.time > windows[0].start
  const aborted = point.phase === 'Recovered' && abortsWorkflow(s)
  const client: Device = probe
    ? {
        icon: 'monitor',
        name: tr('HTTP probe', 'HTTP 探针'),
        detail: aborted
          ? tr('Aborted', '已中止')
          : checked
            ? point.success
              ? '200 OK'
              : tr('504 timeout', '504 超时')
            : point.phase === 'Injected'
              ? tr('Checking', '检查中')
              : 'GET /orders',
        tone: aborted ? 'danger' : checked ? (point.success ? 'good' : 'danger') : undefined,
      }
    : { icon: 'laptop', name: tr('Browser', '浏览器'), detail: tr('shopper', '顾客') }
  function service(i: number): Device {
    const scoped = workflow || i === path || i === path + 1
    const role = workflow
      ? [tr('branch A', '分支 A'), tr('shared pod', '共享 Pod'), tr('branch B', '分支 B')][i]
      : i === path
        ? tr('source pod', '源 Pod')
        : i === path + 1
          ? tr('target pod', '目标 Pod')
          : i === 0
            ? tr('frontend', '前端')
            : tr('backend', '后端')
    return {
      icon: (['browser', 'server', 'db'] as const)[i],
      name: tr(services[i], servicesZh[i]),
      detail: role,
      selected: selecting && scoped,
    }
  }
  const access: Connection = { label: probe ? 'HTTP' : 'HTTPS', solid: true }
  function traffic(i: number): Connection {
    const mark = point.links.get(i)
    if (!mark)
      return {
        label: workflow
          ? i
            ? tr('Branch B', '分支 B')
            : tr('Branch A', '分支 A')
          : i
            ? tr('Stock lookup', '查询库存')
            : 'GET /orders',
      }
    // The compact route runs down from Storefront, then left to Inventory.
    const reverse = compact ? (i === 0 ? '↑ ' : '→ ') : '← '
    const both = compact && i === 0 ? '↕ ' : '↔ '
    const direction = mark.direction === 'both' ? both : mark.direction === 'from' ? reverse : ''
    const label = workflow ? (i ? 'B · ' : 'A · ') + mark.label : mark.label
    return {
      ...mark,
      active: true,
      label: mark.effect === 'netem' ? '+' + mark.delay + ' ms' : direction + label,
      extra: mark.effect === 'netem' ? mark.label : undefined,
    }
  }

  const front = traffic(0)
  const back = traffic(1)
  // Keep the vertical route clear on small screens. In the lower row the
  // active badge sits above the packets, between the two services.
  if (compact) {
    const backY = back.active ? 184 + badgeHeight(back) / 2 : 240
    return {
      boxes: [
        box(6, 6, 156, 119, probe ? tr('MONITOR', '监测') : tr('CLIENT', '客户端'), '', true),
        box(262, 6, 156, 119, tr('FRONTEND', '前端')),
        box(6, 177, 412, 123, group, workflow || schedule ? subtitle : ''),
      ],
      links: [
        wire(109, 62, 313, 62, access, 212, 62),
        wire(340, 125, 340, 208, front, front.active ? 236 : 340, 151),
        wire(313, 240, 111, 240, back, back.active && (workflow || schedule) ? 228 : 212, backY),
      ],
      nodes: [
        probe ? node(84, 54, 46, 95, client) : node(84, 62, 57, 110, { ...client, detail: undefined }),
        node(340, 62, 56, 110, { ...service(0), detail: undefined }),
        node(340, 231, 48, 275, service(1)),
        node(84, 231, 48, 275, service(2)),
      ],
    }
  }
  // With two lanes the return packet passes above the diagonal.
  const backY = back.direction === 'both' ? 83 : 95
  return {
    boxes: [
      box(
        12,
        66,
        146,
        209,
        probe ? tr('WORKFLOW', '工作流') : tr('CLIENT', '客户端'),
        probe ? '' : tr('local', '本地'),
        true,
      ),
      box(248, 19, 592, 308, group, subtitle),
    ],
    links: [
      wire(123, 163, 280, 163, access, 203, 163),
      wire(348, 153, 495, 116, front, front.active ? 405 : 422, front.active ? 80 : 135),
      wire(569, 122, 718, 190, back, back.active ? 660 : 644, back.active ? backY : 156),
    ],
    nodes: [
      node(85, 163, 96, 233, client),
      node(310, 163, 84, 233, service(0)),
      node(532, 108, 86, 173, service(1)),
      node(756, 201, 88, 269, service(2)),
    ],
  }
}
