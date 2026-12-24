import { render } from 'svelte/server'
import { describe, expect, it } from 'vitest'
import Overview from '../../routes/+page.svelte'
import { languageKey } from '../i18n/context'
import { chinese } from '../i18n/text'
import { lessonsZh } from '../i18n/lessons'
import { lessons } from '../lab/catalog'
import Workbench from './Workbench.svelte'

describe('playground entry points', () => {
  it('introduces Chaos Mesh before linking to the three sections', async () => {
    const { body } = await render(Overview)
    expect(body).toContain('What is Chaos Mesh?')
    expect(body).not.toContain('aria-label="Simulation time"')
    expect(body.match(/href="\/pod-kill\/"/g)).toHaveLength(2)
    expect(body).not.toContain('href="/network-delay/"')
    for (const slug of ['pod-kill', 'schedule', 'workflow']) {
      expect(body).toContain('href="/' + slug + '/"')
    }
  })

  it('keeps the same example and lesson routes when using Chinese', async () => {
    const context = new Map([[languageKey, chinese]])
    const overview = await render(Overview, { context })
    expect(overview.body).toContain('什么是 Chaos Mesh？')
    expect(overview.body).toContain('开始第一个实验')
    expect(overview.body.match(/href="\/pod-kill\/"/g)).toHaveLength(2)
    for (const lab of lessons) {
      const { body } = await render(Workbench, { props: { lab }, context })
      expect(body, lab.id).toContain(lessonsZh[lab.id].title)
      expect(body, lab.id).toContain(lessonsZh[lab.id].description)
      expect(body, lab.id).toContain('aria-label="播放时间轴"')
      expect(body, lab.id).toContain('aria-label="实验事件"')
      expect(body, lab.id).toContain('已确认基线')
      expect(body, lab.id).toContain(lab.category.kind)
      expect(body, lab.id).not.toContain('undefined')
    }
  })

  it('opens every lesson paused on step one, before selecting a target', async () => {
    for (const lab of lessons) {
      const { body } = await render(Workbench, { props: { lab } })
      const step = body.match(/aria-current="step"[^>]*>(.*?)<\/button>/s)?.[1]
      expect(step?.replace(/<[^>]*>/g, '').trim(), lab.id).toBe('1 Baseline')
      expect(body, lab.id).toContain('aria-valuetext="0 seconds"')
      expect(body, lab.id).toContain('aria-label="Play timeline"')
      expect(body, lab.id).not.toContain('Targets selected')
    }
  })
})
