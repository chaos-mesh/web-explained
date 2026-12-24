import { english, type Translate } from './i18n/text'
import { lessonsZh } from './i18n/lessons'
import type { Lab } from './lab/catalog'
import { serialize, settingsFor } from './lab/settings'

export const siteName = 'Chaos Mesh Explained'

export function pageInfo(lab?: Lab, tr: Translate = english) {
  const title = lab
    ? tr(lab.title, lessonsZh[lab.id].title) + ' · ' + siteName
    : siteName + tr(' · Interactive playground', ' · 交互式演示')
  const description = lab
    ? tr(
        lab.description + ' Explore ' + lab.category.kind + ' in a simulated shop in your browser.',
        lessonsZh[lab.id].description + '在浏览器中用模拟商城体验 ' + lab.category.kind + '。',
      )
    : tr(
        'Learn how Chaos Mesh tests Kubernetes applications. Simulate faults, schedules and workflows in your browser without a cluster.',
        '了解 Chaos Mesh 如何测试 Kubernetes 应用。在浏览器里跟踪模拟商城的订单，体验故障实验、定时调度和工作流。',
      )
  return {
    title,
    description,
    path: lab ? '/' + lab.id + '/' : '/',
    image: '/share/' + (lab?.id ?? 'overview') + '.png',
  }
}

// Share only the validated experiment settings. A fragment or a tracking ID isn't part of the lesson.
export function shareLink(url: URL, lab?: Lab) {
  const link = new URL(url.origin)
  link.pathname = url.pathname
  if (lab) {
    const settings = settingsFor(lab.fields, url.searchParams)
    link.search = serialize(lab.fields, settings).toString()
  }
  return link.href
}

export function xIntent(url: string, text: string) {
  return 'https://x.com/intent/tweet?' + new URLSearchParams({ text, url }).toString()
}
