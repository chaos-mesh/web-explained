<script lang="ts">
  import { useText } from '#lib/i18n/context.js'
  import { lessonsZh } from '#lib/i18n/lessons.js'
  import { momentsZh } from '#lib/i18n/moments.js'
  import ArrowDown from '@lucide/svelte/icons/arrow-down'
  import Check from '@lucide/svelte/icons/check'
  import ChevronLeft from '@lucide/svelte/icons/chevron-left'
  import ChevronRight from '@lucide/svelte/icons/chevron-right'
  import Pause from '@lucide/svelte/icons/pause'
  import Play from '@lucide/svelte/icons/play'
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw'
  import type { Lab } from '#lib/lab/catalog.js'
  import type { Step } from '#lib/lab/guide.js'
  import {
    defaultReplicas,
    fields,
    type Field,
    type ReplicaCounts,
    type Settings,
    type Value,
  } from '#lib/lab/settings.js'
  import Navigation from './Navigation.svelte'
  import Controls from './Controls.svelte'

  let {
    lab,
    settings,
    replicaCounts,
    steps,
    index,
    seek,
    playback,
    toggle,
    change,
    reset,
  }: {
    lab: Lab
    settings: Settings
    replicaCounts?: ReplicaCounts
    steps: Step[]
    index: number
    seek: (time: number) => void
    playback: 'run' | 'pause' | 'resume' | 'replay'
    toggle: () => void
    change: (key: Field, value: Value) => void
    reset: () => void
  } = $props()
  const t = useText()
  let end = $derived(index === steps.length - 1)
  const subject = $derived(
    lab.section === 'Workflows'
      ? t('workflow', '工作流')
      : lab.section === 'Schedules'
        ? t('schedule', '定时任务')
        : t('experiment', '实验'),
  )
  const playbackLabel = $derived({
    run: t(`Run ${subject}`, `运行${subject}`),
    pause: t(`Pause ${subject}`, `暂停${subject}`),
    resume: t(`Resume ${subject}`, `继续${subject}`),
    replay: t('Run again', '重新运行'),
  })
  // Leave room for the native dropdown arrow and both touch targets at 320px.
  let compactLabels = $derived({
    baseline: t('Baseline', '基线'),
    selection: t('Targets', '目标'),
    injection:
      lab.section === 'Schedules'
        ? t('Schedule', '定时执行')
        : lab.id === 'status-check'
          ? t('HTTP check', 'HTTP 检查')
          : lab.id === 'workflow'
            ? t('Run tasks', '执行任务')
            : lab.id === 'network-delay'
              ? t('Inject delay', '注入延迟')
              : t('Inject fault', '注入故障'),
    removal: lab.section === 'Workflows' ? t('Finish', '完成') : t('Restore', '恢复'),
    recovery: t('Verify', '验证'),
  })
  let dirty = $derived(
    lab.fields.some((key) => settings[key] !== fields[key].initial) ||
      (replicaCounts && Object.entries(replicaCounts).some(([service, count]) => count !== defaultReplicas[service])),
  )
  function jump(to: number) {
    seek(steps[to].time)
  }
  function reveal(item: HTMLElement) {
    const list = item.offsetParent
    if (!(list instanceof HTMLElement) || getComputedStyle(list).overflowY !== 'auto') return
    const top = item.offsetTop - list.scrollTop
    if (top < 0) list.scrollTop = item.offsetTop
    else if (top + item.offsetHeight > list.clientHeight)
      list.scrollTop = item.offsetTop - Math.max(0, list.clientHeight - item.offsetHeight)
  }
</script>

<section class="lesson" aria-label={t('Lesson', '实验教学')}>
  <div class="lesson-body">
    <div class="heading">
      <div class="kind">
        <code>{lab.category.kind}</code>
        <nav aria-label={t('Experiment sections', '实验分区')}>
          <a href="#yaml">YAML <ArrowDown size={12} /></a>
          <a href="#events">{t('Events', '事件')} <ArrowDown size={12} /></a>
        </nav>
        {#if dirty}
          <button
            type="button"
            class="icon-button restore"
            onclick={reset}
            title={t('Restore defaults', '恢复默认值')}
            aria-label={t('Restore defaults', '恢复默认值')}
          >
            <RotateCcw size={15} />
          </button>
        {/if}
      </div>
      <Navigation {lab} />
      <p>{t(lab.description, lessonsZh[lab.id].description)}</p>
    </div>
    <div class="steps">
      <div class="compact">
        <button
          class="icon-button"
          type="button"
          aria-label={t('Previous step', '上一步')}
          disabled={index === 0}
          onclick={() => jump(index - 1)}
        >
          <ChevronLeft size={17} />
        </button>
        <select
          class="select"
          aria-label={t('Lesson step', '当前步骤')}
          value={index}
          onchange={(e) => jump(Number(e.currentTarget.value))}
        >
          {#each steps as step, i (step.stage)}
            <option value={i}>{i + 1} / {steps.length} · {compactLabels[step.stage]}</option>
          {/each}
        </select>
        <button
          class="icon-button"
          type="button"
          aria-label={end ? t('Back to start', '回到起点') : t('Next step', '下一步')}
          onclick={() => jump(end ? 0 : index + 1)}
        >
          {#if end}<RotateCcw size={16} />{:else}<ChevronRight size={17} />{/if}
        </button>
      </div>
      <ol aria-label={t('Lesson steps', '实验步骤')}>
        {#each steps as step, i (step.stage)}
          <li class={{ done: i < index, active: i === index }} {@attach i === index ? reveal : undefined}>
            <button type="button" class="jump" aria-current={i === index ? 'step' : undefined} onclick={() => jump(i)}>
              <span class="number">
                {#if i < index}<Check size={13} strokeWidth={2.5} />{:else}{i + 1}{/if}
              </span>
              {t(step.title, momentsZh[step.title])}
            </button>
            {#if i === index}
              <div class="explanation">
                <p>{step.detail}</p>
                {#if step.fields.length}
                  <Controls keys={step.fields} {settings} {replicaCounts} {change} />
                {/if}
              </div>
            {/if}
          </li>
        {/each}
      </ol>
    </div>
  </div>
  <div class="bottom">
    <button class="primary btn" type="button" onclick={toggle}>
      {#if playback === 'pause'}
        <Pause size={14} fill="currentColor" />
      {:else if playback === 'replay'}
        <RotateCcw size={14} />
      {:else}
        <Play size={14} fill="currentColor" />
      {/if}
      {playbackLabel[playback]}
    </button>
    <div class="step-actions">
      <button class="action" type="button" disabled={index === 0} onclick={() => jump(index - 1)}>
        <ChevronLeft size={16} />{t('Back', '上一步')}
      </button>
      <button class="action" type="button" onclick={() => jump(end ? 0 : index + 1)}>
        {#if end}
          {t('Back to start', '回到起点')} <RotateCcw size={15} />
        {:else}
          {t('Next step', '下一步')} <ChevronRight size={16} />
        {/if}
      </button>
    </div>
  </div>
</section>

<style>
  .lesson {
    grid-area: lesson;
    display: flex;
    flex-direction: column;
    min-block-size: 0;
    min-inline-size: 0;
    border-inline-end: 1px solid var(--edge);
    background: var(--surface);
    --marker: 1.375rem;
    --step-height: 2.85rem;
  }
  .heading {
    margin: 0 var(--gutter);
    padding-block-start: max(0.5rem, (var(--bar) - var(--control-size)) / 2);
    padding-block-end: clamp(1rem, 2.4dvh, 1.5rem);
    border-block-end: 1px solid var(--line);
  }
  .kind {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-block-size: var(--control-size);
    gap: 0.5rem;
  }
  .kind code {
    color: var(--accent);
    font-size: 0.75rem;
  }
  nav {
    display: none;
    margin-inline-start: auto;
    align-items: center;
    gap: 0.75rem;
  }
  nav a {
    display: inline-flex;
    align-items: center;
    gap: 0.1rem;
    padding-block: 0.45rem;
    margin-block: -0.45rem;
    font-size: 0.785rem;
    color: var(--muted);
  }
  nav a:hover {
    color: var(--accent);
  }
  .heading p {
    font-size: 0.86rem;
  }
  p {
    line-height: 1.55;
    color: var(--muted);
    overflow-wrap: anywhere;
    text-wrap: pretty;
  }
  .lesson-body,
  .steps {
    display: contents;
  }
  .compact {
    display: none;
  }
  ol {
    min-height: 0;
    flex: 1;
    overflow: auto;
    position: relative;
    padding-block: 0.55rem;
    scrollbar-width: thin;
  }
  li {
    position: relative;
    padding-inline: var(--gutter);
  }
  li:not(:last-child)::before {
    content: '';
    position: absolute;
    inset-inline-start: calc(var(--gutter) + var(--marker) / 2 - 0.5px);
    inset-block: calc(var(--step-height) / 2) calc(var(--step-height) / -2);
    width: 1px;
    background: var(--edge);
  }
  li.done::before {
    background: var(--pale);
  }
  .jump {
    text-align: start;
    display: flex;
    align-items: center;
    gap: 0.7rem;
    position: relative;
    width: 100%;
    min-height: var(--step-height);
    color: var(--muted);
    line-height: 1.35;
    font-size: 0.875rem;
    letter-spacing: -0.008em;
  }
  .number {
    color: var(--quiet);
    flex: none;
    display: grid;
    place-items: center;
    width: var(--marker);
    height: var(--marker);
    background: var(--surface);
    border: 1px solid var(--edge);
    border-radius: 50%;
    font: 500 0.73rem var(--mono);
  }
  .done .jump {
    color: var(--ink);
  }
  .done .number {
    color: var(--accent);
    border-color: var(--pale);
  }
  .active .jump {
    font-weight: 500;
    color: var(--accent);
  }
  .jump:hover {
    color: var(--accent);
  }
  .active .number {
    background: var(--primary);
    color: white;
    border-color: var(--primary);
  }
  .explanation {
    padding-inline-start: calc(var(--marker) + 0.7rem);
    padding-block-end: 0.95rem;
    font-size: 0.813rem;
  }
  .bottom {
    display: grid;
    gap: 0.5rem;
    border-top: 1px solid var(--line);
    padding: 1rem var(--gutter) 0.75rem;
  }
  .step-actions {
    display: flex;
    justify-content: space-between;
  }
  .step-actions .action {
    gap: 0.25rem;
    color: var(--muted);
  }
  @media (width>=48rem) {
    .lesson {
      position: sticky;
      inset-block-start: var(--header);
      max-block-size: calc(100dvh - var(--header));
    }
  }
  @media (width>=48rem) and (height<34rem) {
    .lesson-body {
      display: block;
      position: relative;
      flex: 1;
      overflow-y: auto;
      scrollbar-width: thin;
    }
    ol {
      position: static;
      overflow: visible;
    }
  }
  @media (width>=48rem) and (height<=50rem) {
    .lesson {
      --step-height: 2.5rem;
    }
    .heading {
      padding-block-end: 0.9rem;
    }
    ol {
      padding-block: 0.3rem;
    }
    .explanation {
      padding-block-end: 0.7rem;
    }
    .bottom {
      padding-block: 0.75rem 0.5rem;
    }
  }
  @media (width<74rem) {
    .kind {
      flex-wrap: wrap;
    }
    nav {
      display: flex;
    }
  }
  @media (width<24rem) {
    .kind:has(.restore) nav {
      gap: 0.5rem;
    }
    .kind:has(.restore) nav :global(svg) {
      display: none;
    }
  }
  @media (48rem<=width<74rem) {
    .heading {
      display: grid;
      grid-template-columns: minmax(0, 1fr) var(--control-size);
      grid-template-rows: var(--control-size);
      align-items: center;
      padding-block-end: 0.9rem;
    }
    .kind {
      display: contents;
    }
    .kind code {
      grid-area: 1/1;
    }
    .restore {
      grid-area: 1/2;
    }
    .heading p,
    nav {
      grid-column: 1/-1;
    }
    nav {
      grid-row: 4;
      margin: 0.6rem 0 0;
      gap: 1rem;
    }
    nav a {
      color: var(--accent);
    }
  }
  @media (pointer: coarse) and (width>=48rem) and (height<=52rem) {
    .heading {
      padding-block-end: 0.75rem;
    }
    ol {
      padding-block: 0;
    }
    .explanation {
      padding-block-end: 0.5rem;
    }
    .bottom {
      padding-block: 0.5rem;
    }
  }
  @media (width<48rem) {
    .lesson {
      display: contents;
    }
    .heading {
      grid-area: heading;
      padding-block: 0.25rem 0.75rem;
    }
    .kind nav a {
      min-block-size: var(--control-size);
      padding-block: 0;
      margin-block: 0;
    }
    .heading p {
      text-wrap: balance;
      font-size: 0.845rem;
    }
    .steps {
      grid-area: steps;
      display: block;
      padding: 0.5rem var(--gutter) 0;
      border-top: 1px solid var(--edge);
      background: var(--surface);
    }
    .compact {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .compact select {
      flex: 1;
    }
    .jump,
    .step-actions,
    li:not(.active),
    li::before {
      display: none;
    }
    .explanation,
    li,
    ol {
      padding: 0;
    }
    .explanation {
      margin-top: 0.5rem;
    }
    .bottom {
      grid-area: playback;
      padding: 0.75rem var(--gutter);
      background: var(--surface);
      border: 0;
    }
    ol {
      overflow: visible;
    }
  }
</style>
