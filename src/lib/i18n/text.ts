import type { Lab } from '../lab/catalog'

export type Language = 'en' | 'zh-CN'

// The model can also be evaluated without mounting a UI (prerendering and tests).
export type Translate = (en: string, zh: string) => string
export const english: Translate = (en) => en
export const chinese: Translate = (_, zh) => zh

export const sectionsZh: Record<Lab['section'], string> = {
  Experiments: '故障实验',
  Schedules: '定时调度',
  Workflows: '工作流',
}

export const servicesZh = ['商城前台', '结账服务', '库存服务'] as const
