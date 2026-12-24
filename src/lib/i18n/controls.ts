import type { Field } from '../lab/settings'
import { sectionsZh } from './text'

export const groupNamesZh: Record<string, string> = {
  ...sectionsZh,
  Network: '网络',
  DNS: 'DNS',
  Workloads: '工作负载',
  Application: '应用',
  'Storage and kernel': '存储与内核',
  Infrastructure: '基础设施',
}

export const fieldsZh: Record<Field, string> = {
  link: '流量路径',
  direction: '方向',
  latency: '延迟',
  duration: '持续时间',
  timeout: '请求超时',
  loss: '丢包率',
  duplicate: '重复率',
  corrupt: '损坏率',
  bandwidth: '带宽',
  service: '目标服务',
  mode: '选择模式',
  replicas: '副本数',
  path: '匹配路径',
  cpu: 'CPU 负载',
  size: '内存分配量',
  skew: '时钟偏移',
  percent: '受影响的读取比例',
  probability: '失败概率',
  interval: '执行间隔',
  execution: '执行方式',
  threshold: '连续失败阈值',
  abort: '失败时终止',
  cluster: '远程集群',
}

// Values in the URL and manifest always use the original identifiers.
export const optionsZh: Record<string, string> = {
  front: '商城前台 → 结账服务',
  back: '结账服务 → 库存服务',
  to: '去程',
  from: '回程',
  both: '双向',
  checkout: '结账服务',
  inventory: '库存服务',
  one: '一个 Pod',
  all: '全部 Pod',
  Serial: '串行',
  Parallel: '并行',
  yes: '是',
  no: '否',
}
