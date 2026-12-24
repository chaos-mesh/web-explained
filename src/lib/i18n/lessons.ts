import type { Experiment } from '../lab/catalog'
import type { Lesson } from '../lab/lesson'

type Copy = Pick<Lesson, 'title' | 'description' | 'tryIt'>

function instanceStop(provider: string, kind: string): Copy {
  return {
    title: '停止 ' + provider + ' 实例',
    description: '停止运行库存服务的 ' + kind + '，观察商城失去后端后的表现。',
    tryIt: '把时间轴移到实验结束之后。云平台会重新启动实例，应用还要等一段时间才能就绪。',
  }
}

export const lessonsZh: Record<Experiment, Copy> = {
  'network-delay': {
    title: '网络延迟',
    description: '放慢一段网络连接，看看结账时要多等多久。',
    tryIt: '把方向改为「双向」。请求和响应各经过一次慢速链路，延迟会累加。',
  },
  'network-loss': {
    title: '网络丢包',
    description: '丢弃链路上的一部分数据包，看看还有多少订单能完成。',
    tryIt: '将丢包率设为 50%，比较「去程」和「双向」。在这个模型里，请求和响应都送达才算成功。',
  },
  'network-partition': {
    title: '网络分区',
    description: '两个服务都在运行时，切断它们之间的连接。',
    tryIt: '将「去程」改为「回程」。这时请求能到达目标，但响应无法返回。',
  },
  'network-duplicate': {
    title: '网络重复包',
    description: '复制链路上的数据包，观察 TCP 如何处理重复包。',
    tryIt: '将方向改为「双向」，重复率设为 100%。链路上的包数翻倍，但每笔订单只处理一次。',
  },
  'network-corrupt': {
    title: '数据包损坏',
    description: '损坏一部分数据包，观察接收方如何处理。',
    tryIt: '与丢包实验对比。这里接收方会在校验后丢弃损坏的包，商城不会重试。',
  },
  'network-bandwidth': {
    title: '带宽限制',
    description: '限制传输一个 80 kB 请求时可用的带宽。',
    tryIt: '带宽翻倍，传输时间就会减半。商城处理订单本身仍需 40 ms。',
  },
  'network-netem': {
    title: '延迟与丢包',
    description: '在同一条 netem 规则中同时配置延迟和丢包。',
    tryIt: '把延迟调到超过超时时间。即使请求没有丢包，也可能无法及时返回。',
  },
  'dns-error': {
    title: 'DNS 解析失败',
    description: '在建立连接之前，让服务名解析失败。',
    tryIt: '切换目标服务。只有查询该服务名的调用方会收到错误。演示中没有使用 DNS 缓存。',
  },
  'dns-random': {
    title: 'DNS 随机应答',
    description: '让服务名解析到一个意料之外的地址。',
    tryIt: '和 DNS 解析失败进行对比。这里解析成功了，但返回的地址指向一台无法访问的主机。',
  },
  'pod-kill': {
    title: '删除 Pod',
    description: '删除选中的 Pod，观察 Deployment 如何补足副本。',
    tryIt: '回到「选择目标」，换一个服务再试。比较新 Pod 启动期间，两个服务各有多少个 Pod 能继续处理订单。',
  },
  'container-kill': {
    title: '终止容器',
    description: '停止应用容器，观察它如何在原来的 Pod 内重启。',
    tryIt: '和删除 Pod 进行对比。当 restartPolicy 为 Always 时，kubelet 会重启容器，Pod 的身份保持不变。',
  },
  'pod-failure': {
    title: 'Pod 故障',
    description: '让选中的 Pod 持续不可用，直到实验结束。',
    tryIt: '选择全部 Pod。故障解除、Pod 重新就绪之前，服务没有可用的后端。',
  },
  'stress-cpu': {
    title: 'CPU 压力',
    description: '让压力进程争用 CPU，观察请求排队时间的变化。',
    tryIt: '把负载调到 80% 以上。这个模型让应用和一个压力进程共用一个 CPU 核心。',
  },
  'stress-memory': {
    title: '内存压力',
    description: '在内存上限为 256 MiB 的容器里分配额外内存。',
    tryIt: '应用已占用 64 MiB。把分配量调到超过剩余内存，看看压力进程会怎样。',
  },
  'time-skew': {
    title: '时钟偏移',
    description: '调快服务的时钟，检查刚签发的令牌是否仍然有效。',
    tryIt: '令牌签发时还有 60 秒有效期。时钟快了 60 秒的服务会把新令牌判断为已过期。',
  },
  'http-delay': {
    title: 'HTTP 响应延迟',
    description: '仅延迟符合条件的响应，其他路径不受影响。',
    tryIt: '把匹配路径改为 /health。商城发送的是 GET /orders，因此不会触发故障。',
  },
  'http-abort': {
    title: '中断 HTTP 响应',
    description: '在调用方收到响应前中断匹配的连接。',
    tryIt: '选择 /health 可让 GET /orders 正常通过。触发中断时，连接会在返回状态码之前关闭。',
  },
  'jvm-latency': {
    title: 'Java 方法延迟',
    description: '延迟库存服务 JVM 内的库存查询方法。',
    tryIt: '将方法延迟调到超过调用方的剩余等待时间。此时网络正常，但 Java 方法迟迟不返回。',
  },
  'io-latency': {
    title: '文件读取延迟',
    description: '延迟从库存服务的数据卷中读取库存文件的操作。',
    tryIt: '把受影响的读取比例降到 50%。每次命中的读取仍然承受完整延迟，但平均耗时会下降。',
  },
  'io-fault': {
    title: '文件读取失败',
    description: '让库存服务读取库存文件时收到 I/O 错误。',
    tryIt: '降低返回 EIO 的读取比例。在这个模型里，每笔订单都要读取一次文件。',
  },
  'block-delay': {
    title: '块设备延迟',
    description: '为库存服务本地卷上的每次磁盘操作增加延迟。',
    tryIt: '和文件读取延迟对比。这里每次库存查询都要依次读取两个数据块。',
  },
  'kernel-failure': {
    title: '内核内存分配失败',
    description: '模拟指定 Linux 调用链中的内存分配失败。',
    tryIt: '调整失败概率。模型假设每次操作只有一次符合条件的内存分配，失败后不重试。',
  },
  'host-delay': {
    title: '主机网络延迟',
    description: '延迟结账服务所在物理机发往库存服务的流量。',
    tryIt: '主机规则会匹配网络接口和目标地址。调整延迟，和客户端的超时时间进行对比。',
  },
  'aws-stop': instanceStop('AWS', 'EC2 实例'),
  'azure-stop': instanceStop('Azure', '虚拟机'),
  'gcp-stop': instanceStop('GCP', 'Compute Engine 实例'),
  'remote-cluster': {
    title: '远程集群',
    description: '从控制集群向远程商城集群下发实验。',
    tryIt: '切换集群，查看 YAML 中的 remoteCluster。只有选中的商城集群会收到实验。',
  },
  schedule: {
    title: '定时删除 Pod',
    description: '周期性地删除 Pod，对比连续两次执行的结果。',
    tryIt: '将副本数设为 1，观察新 Pod 就绪前的服务中断。这里只展示持续调度中的两次执行。',
  },
  'scheduled-delay': {
    title: '定时网络延迟',
    description: '每隔一段时间注入一次持续 5 秒的网络延迟。',
    tryIt: '调整执行间隔，比较两次注入之间的正常运行时间。预览结束后，实际调度仍会继续。',
  },
  workflow: {
    title: '网络故障工作流',
    description: '依次或同时注入两个网络故障。',
    tryIt: '切换到「并行」。两段链路同时变慢，一笔订单会承受两次延迟。',
  },
  'status-check': {
    title: '状态检查',
    description: '当 HTTP 检查连续失败时，让工作流提前终止。',
    tryIt: '将延迟调高到商城超时，再关闭「失败时终止」。HTTP 检查每秒都会查看一次商城的响应。',
  },
}
