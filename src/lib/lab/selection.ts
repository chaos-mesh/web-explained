import { english, servicesZh, type Translate } from '../i18n/text'
import type { Experiment } from './catalog'
import { pathIndex, services, targetIndex, type Settings } from './settings'

// A selection is resolved before the effect starts. A selected service can still be healthy.
type Selection = { targets: number[]; detail: string }

export function selection(id: Experiment, s: Settings, tr: Translate = english): Selection {
  const index = targetIndex(s.service)
  const service = services[index]
  const selected = (detail: string, ...targets: number[]) => ({ detail, targets })
  switch (id) {
    case 'scheduled-delay':
    case 'network-delay':
    case 'network-partition':
    case 'network-duplicate':
    case 'network-corrupt':
    case 'network-bandwidth':
    case 'network-netem':
    case 'network-loss': {
      const path = pathIndex(s.link)
      const source = services[path]
      const destination = services[path + 1]
      const packets =
        s.direction === 'both' ? 'requests and replies' : s.direction === 'from' ? 'replies only' : 'requests only'
      return selected(
        tr(
          `The selector matches ${source} pods in demo-shop. The target matches ${destination} pods. Direction “${s.direction}” affects ${packets}.`,
          `在 demo-shop 中，源端选中${servicesZh[path]}的 Pod，目标端选中${servicesZh[path + 1]}的 Pod。方向为 ${s.direction}，${s.direction === 'both' ? '请求和响应均受影响' : s.direction === 'from' ? '仅响应受影响' : '仅请求受影响'}。`,
        ),
        path,
        path + 1,
      )
    }
    case 'pod-kill':
    case 'pod-failure':
    case 'container-kill':
    case 'schedule': {
      const selectedPods = s.replicas === 1 ? 'that pod' : s.mode === 'one' ? 'one of them' : 'all of them'
      const selectedZh = s.replicas === 1 ? '这个 Pod' : s.mode === 'one' ? '其中一个' : '全部'
      const pods = s.replicas === 1 ? 'one pod' : `${s.replicas} pods`
      const action = id === 'schedule' ? `Every ${s.interval} seconds, a new PodChaos selects` : 'PodChaos selects'
      return selected(
        tr(
          `The app=${s.service} label matches ${pods} in demo-shop. ${action} ${selectedPods}.`,
          `在 demo-shop 中，标签 app=${s.service} 匹配 ${s.replicas} 个 Pod。${id === 'schedule' ? `每隔 ${s.interval} 秒，新建的 ` : ''}PodChaos 选中${selectedZh}。`,
        ),
        index,
      )
    }
    case 'http-delay':
    case 'http-abort':
      return selected(
        tr(
          `HTTPChaos watches responses on Checkout port 8080. The path filter is ${s.path}. The store calls GET /orders.`,
          `HTTPChaos 监测结账服务 8080 端口上路径为 ${s.path} 的响应。商城前台发出 GET /orders 请求。`,
        ),
        1,
      )
    case 'dns-error':
    case 'dns-random':
      return selected(
        tr(
          `The selector matches the caller, ${services[index - 1]}. The DNS pattern matches queries for ${s.service}.demo-shop.svc.cluster.local.`,
          `选择器匹配发起请求的${servicesZh[index - 1]}。DNS 规则匹配对 ${s.service}.demo-shop.svc.cluster.local 的查询。`,
        ),
        index - 1,
      )
    case 'stress-cpu':
    case 'stress-memory':
      return selected(
        tr(
          `StressChaos runs one ${id === 'stress-cpu' ? 'CPU' : 'memory'} worker in the ${s.service} container of each ${service} pod.`,
          `StressChaos 在${servicesZh[index]}每个 Pod 的 ${s.service} 容器中启动一个 ${id === 'stress-cpu' ? 'CPU' : '内存'} 压测进程。`,
        ),
        index,
      )
    case 'time-skew':
      return selected(
        tr(
          `TimeChaos moves CLOCK_REALTIME forward in ${service} pods. The clock that issued the token stays unchanged.`,
          `TimeChaos 拨快${servicesZh[index]}各个 Pod 的 CLOCK_REALTIME 时钟。签发令牌的系统时钟保持不变。`,
        ),
        index,
      )
    case 'io-fault':
    case 'io-latency':
      return selected(
        tr(
          'IOChaos selects Inventory pods and matches read operations on /data/stock.bin inside the /data volume.',
          'IOChaos 选中库存服务的 Pod，匹配 /data 卷中对 /data/stock.bin 的读操作。',
        ),
        2,
      )
    case 'jvm-latency':
      return selected(
        tr(
          'JVMChaos targets the lookup method of shop.Stock in each Inventory application container.',
          'JVMChaos 选中库存服务每个应用容器中 shop.Stock 的 lookup 方法。',
        ),
        2,
      )
    case 'block-delay':
      return selected(
        tr(
          'BlockChaos targets the device backing the stock volume in Inventory pods. All reads on that device are in scope.',
          'BlockChaos 选中库存服务 Pod 中库存数据卷对应的块设备。该设备上的所有读操作都会受到影响。',
        ),
        2,
      )
    case 'kernel-failure':
      return selected(
        tr(
          'KernelChaos selects one Inventory pod and matches allocations along the Linux read system call path.',
          'KernelChaos 选中一个库存服务 Pod，匹配 Linux 执行 read 系统调用时的内存分配操作。',
        ),
        2,
      )
    case 'host-delay':
      return selected(
        tr(
          'The rule matches packets leaving the Checkout host on eth0 for Inventory at 192.0.2.25.',
          '规则匹配从结账服务主机的 eth0 网卡发往库存服务（192.0.2.25）的数据包。',
        ),
        1,
      )
    case 'aws-stop':
    case 'azure-stop':
    case 'gcp-stop':
      return selected(
        tr(
          'The example provider account contains one instance that serves Inventory. The shop has no standby instance.',
          '示例云账号中只有一台实例运行库存服务，商城没有备用实例。',
        ),
        2,
      )
    case 'workflow':
      return selected(
        tr(
          `The workflow groups two NetworkChaos templates in a ${s.execution} node. Each template has its own ${s.duration} second deadline.`,
          `工作流在 ${s.execution} 节点中${s.execution === 'Parallel' ? '并行' : '串行'}运行两个 NetworkChaos 模板。每个模板的执行时限为 ${s.duration} 秒。`,
        ),
        0,
        1,
        2,
      )
    case 'status-check':
      return selected(
        tr(
          'NetworkChaos targets Storefront requests to Checkout. A separate HTTP probe expects GET /orders on Storefront to return 200.',
          'NetworkChaos 选中商城前台发往结账服务的请求。独立的 HTTP 探针检查商城前台的 GET /orders 是否返回 200。',
        ),
        0,
        1,
      )
    case 'remote-cluster':
      return selected(
        tr(
          `The remoteCluster field points to shop-${s.cluster}. Its NetworkChaos selects traffic from Checkout to Inventory in demo-shop.`,
          `remoteCluster 指向 shop-${s.cluster}。该集群中的 NetworkChaos 选中 demo-shop 内从结账服务发往库存服务的流量。`,
        ),
        1,
        2,
      )
  }
}
