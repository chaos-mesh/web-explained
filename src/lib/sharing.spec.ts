import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { chinese, english } from './i18n/text'
import { lessons, networkDelay } from './lab/catalog'
import { pageInfo, shareLink, xIntent } from './sharing'

describe('links and social previews', () => {
  it('keeps a stable canonical path and a distinct title, description and preview for each page', () => {
    const pages = [undefined, ...lessons]
    const info = pages.map((lab) => pageInfo(lab))
    for (const key of ['path', 'title', 'description', 'image'] as const) {
      expect(new Set(info.map((page) => page[key])).size, key).toBe(pages.length)
    }
    for (const lab of pages) {
      const en = pageInfo(lab)
      const zh = pageInfo(lab, chinese)
      expect(zh).toMatchObject({ path: en.path, image: en.image })
      expect(zh.title).not.toBe(en.title)
      expect(zh.description).not.toBe(en.description)
    }
  })

  it('ships the preview declared for every route at the advertised size', () => {
    for (const lab of [undefined, ...lessons]) {
      const { image } = pageInfo(lab)
      const bytes = readFileSync('static' + image)
      expect(bytes.toString('ascii', 1, 4), image).toBe('PNG')
      expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], image).toEqual([1200, 630])
    }
  })

  it('preserves applicable settings through both layers of URL encoding', () => {
    const address = new URL(
      'https://shop.example/network-delay/?direction=both&duration=15&latency=250&tracking=skip&service=inventory#events',
    )
    const shared = shareLink(address, networkDelay)
    expect(shared).toBe('https://shop.example/network-delay/?latency=250&duration=15&direction=both')
    expect(pageInfo(networkDelay).path).toBe('/network-delay/')
    for (const translate of [english, chinese]) {
      const { title, description } = pageInfo(networkDelay, translate)
      const text = title + '\n' + description
      const intent = new URL(xIntent(shared, text))
      expect(intent.origin + intent.pathname).toBe('https://x.com/intent/tweet')
      expect(intent.searchParams.get('url')).toBe(shared)
      expect(intent.searchParams.get('text')).toBe(text)
    }
  })

  it('drops invalid values, unrelated parameters and fragments', () => {
    expect(shareLink(new URL('https://shop.example/?utm_campaign=test#shop'))).toBe('https://shop.example/')
    expect(shareLink(new URL('https://shop.example/network-delay/?latency=-5&direction=left'), networkDelay)).toBe(
      'https://shop.example/network-delay/',
    )
    const pod = lessons.find((lab) => lab.id === 'pod-kill')!
    const custom = 'https://shop.example/pod-kill/?service=inventory&replicas=3'
    expect(shareLink(new URL(custom), pod)).toBe(custom)
  })
})
