<script lang="ts">
  import { useText } from '#lib/i18n/context.js'
  import Network from '@lucide/svelte/icons/network'
  import Pause from '@lucide/svelte/icons/pause'
  import Play from '@lucide/svelte/icons/play'
  import { prefersReducedMotion } from 'svelte/motion'
  import { introductoryExperiment } from '#lib/lab/catalog.js'
  import { settingsFor } from '#lib/lab/settings.js'
  import { simulate } from '#lib/lab/simulation.js'
  import { namespace } from '#lib/lab/targets.js'
  import ShopIllustration from './ShopIllustration.svelte'

  const t = useText()
  const settings = settingsFor([])
  const shop = simulate(introductoryExperiment, settings)
  const latency = shop.samples[0].latency
  const stages = $derived([
    {
      title: t('Establish a baseline', '确认正常状态'),
      short: t('Baseline', '基线'),
      time: 0,
      detail: t(
        'Three pods run the Checkout service. Each order takes ' + latency + ' ms.',
        '结账服务由 3 个 Pod 提供。每笔订单耗时 ' + latency + ' ms。',
      ),
    },
    {
      title: t('Inject a controlled fault', '注入可控故障'),
      short: t('Inject', '注入'),
      time: shop.windows[0].start,
      detail: t(
        'Chaos Mesh deletes one pod. Can shoppers still place orders?',
        'Chaos Mesh 删除了一个 Pod，顾客还能下单吗？',
      ),
    },
    {
      title: t('Observe the impact', '观察故障影响'),
      short: t('Observe', '观察'),
      time: shop.preview,
      detail: t(
        'Two pods handle all orders while Kubernetes starts a replacement.',
        'Kubernetes 正在启动新 Pod。其余两个 Pod 接手了所有订单。',
      ),
    },
    {
      title: t('Verify recovery', '验证服务恢复'),
      short: t('Recover', '恢复'),
      time: shop.total,
      detail: t(
        'The new pod is ready. All three pods share the traffic again.',
        '新 Pod 已就绪，3 个 Pod 再次共同处理请求。',
      ),
    },
  ])
  // One clock drives the numbered step, its progress ring and the shop illustration.
  const stageMs = 3600
  let elapsed = $state(0)
  const index = $derived(Math.floor(elapsed / stageMs))
  const progress = $derived((elapsed % stageMs) / stageMs)
  let stage = $derived(stages[index])
  let point = $derived(shop.samples[stage.time])
  let playback = $state<boolean>()
  let playing = $derived(playback ?? !prefersReducedMotion.current)
  const playbackLabel = $derived(playing ? t('Pause example', '暂停演示') : t('Play example', '播放演示'))
  let visible = $state(typeof document === 'undefined' || !document.hidden)
  let running = $derived(visible && playing)

  $effect(() => {
    if (!running) return
    let previous = performance.now()
    function advance(now: number) {
      elapsed = (elapsed + Math.max(0, now - previous)) % (stageMs * stages.length)
      previous = now
      frame = requestAnimationFrame(advance)
    }
    let frame = requestAnimationFrame(advance)
    return () => cancelAnimationFrame(frame)
  })
</script>

<svelte:document onvisibilitychange={() => (visible = !document.hidden)} />

<section class="story" aria-labelledby="intro-title">
  <div class="intro">
    <h1 id="intro-title">{t('What is Chaos Mesh?', '什么是 Chaos Mesh？')}</h1>
    <p>
      {t(
        'Chaos Mesh is an open-source chaos engineering platform for Kubernetes.',
        'Chaos Mesh 是面向 Kubernetes 的开源混沌工程平台。',
      )}
    </p>
    <p>
      {t(
        'It lets you simulate network delays and service outages to test your system’s resilience and spot weaknesses early.',
        '它能帮你模拟网络延迟、服务中断等故障，检验系统的容错能力，提前发现薄弱环节。',
      )}
    </p>
  </div>

  <div class="process">
    <h2 id="how">{t('Let’s test a checkout service', '以商城的结账服务为例')}</h2>
    <ol aria-labelledby="how">
      {#each stages as item, i (item.time)}
        <li class={{ past: i < index }}>
          <button
            type="button"
            aria-controls="shop"
            aria-current={i === index ? 'step' : undefined}
            onclick={() => {
              playback = false
              elapsed = i * stageMs
            }}
          >
            <span class="number" aria-hidden="true">
              {i + 1}
              {#if i === index && !prefersReducedMotion.current}
                <svg class="timer" viewBox="0 0 32 32" fill="none">
                  <circle cx="16" cy="16" r="15" stroke="var(--pale)" />
                  <circle
                    cx="16"
                    cy="16"
                    r="15"
                    stroke="var(--accent)"
                    stroke-width="1.75"
                    stroke-linecap="round"
                    pathLength="100"
                    stroke-dasharray="100"
                    stroke-dashoffset={100 * (1 - progress)}
                  />
                </svg>
              {/if}
            </span>
            <span class="full">{item.title}</span>
            <span class="short">{item.short}</span>
          </button>
        </li>
      {/each}
    </ol>
  </div>

  <figure id="shop">
    <div class="toolbar">
      <span><Network size={16} />{namespace}</span>
      <button class="btn" type="button" aria-label={playbackLabel} onclick={() => (playback = !playing)}>
        {#if playing}
          <Pause size={13} fill="currentColor" />
        {:else}
          <Play size={13} fill="currentColor" />
        {/if}
        <span class="full">{playbackLabel}</span>
        <span class="short">{playing ? t('Pause', '暂停') : t('Play', '播放')}</span>
      </button>
    </div>
    <ShopIllustration
      {point}
      playing={running}
      count={settings.replicas}
      deleted={point.time === shop.windows[0].start}
    />
    <figcaption>
      <div class="reading">
        <span><strong>{point.ready}/{settings.replicas}</strong> {t('pods ready', 'Pod 已就绪')}</span>
        <span><strong>{point.success}%</strong> {t('orders completed', '订单完成率')}</span>
      </div>
      <div class="detail" aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
        {#each stages as item (item.time)}
          <p class={{ current: item === stage }} aria-hidden={item !== stage}>{item.detail}</p>
        {/each}
      </div>
    </figcaption>
  </figure>
</section>

<style>
  .story {
    display: grid;
    grid-template-columns: minmax(0, 0.75fr) minmax(0, 1.25fr);
    grid-template-areas: 'intro shop' 'process shop';
    gap: clamp(1rem, var(--space), 1.5rem) clamp(2.5rem, 5vw, 5rem);
    align-items: center;
  }
  .intro {
    grid-area: intro;
    align-self: end;
  }
  h1,
  h2 {
    font-weight: 550;
    letter-spacing: -0.026em;
    line-height: 1.3;
  }
  h1 {
    font-size: clamp(1.7rem, 1rem + 1.4vw, 2.25rem);
    letter-spacing: -0.04em;
    text-wrap: balance;
  }
  .intro p {
    margin-block-start: 0.8rem;
    color: var(--text);
    line-height: 1.65;
    font-size: clamp(0.925rem, 0.79rem + 0.24vw, 1rem);
    text-wrap: pretty;
  }
  .process {
    grid-area: process;
    align-self: start;
  }
  h2 {
    font-size: var(--heading);
  }
  ol {
    margin-block-start: 0.625rem;
  }
  li {
    position: relative;
    --number: 1.45rem;
    --item: clamp(2.25rem, 5dvh, 2.625rem);
  }
  li:not(:last-child)::before {
    content: '';
    position: absolute;
    inset-inline-start: calc(var(--number) / 2 - 0.5px);
    inset-block: calc(var(--item) / 2) calc(var(--item) / -2);
    border-left: 1px solid var(--edge);
  }
  li button {
    display: flex;
    position: relative;
    align-items: center;
    gap: 0.8rem;
    text-align: start;
    width: 100%;
    min-height: var(--item);
    color: var(--muted);
    font-size: 0.93rem;
  }
  .short {
    display: none;
  }
  .number {
    position: relative;
    display: grid;
    place-items: center;
    width: var(--number);
    height: var(--number);
    background: var(--paper);
    border: 1px solid var(--edge);
    font: 500 0.75rem var(--mono);
    border-radius: 50%;
    flex-shrink: 0;
  }
  .timer {
    position: absolute;
    inset: -5px;
    width: calc(100% + 10px);
    height: calc(100% + 10px);
    transform: rotate(-90deg);
    pointer-events: none;
  }
  li.past::before {
    border-color: var(--accent);
  }
  .past .number {
    color: var(--accent);
    background: var(--tint);
    border-color: var(--pale);
  }
  @media (prefers-reduced-motion: no-preference) {
    li:not(:last-child)::before {
      transition: border-color 0.32s ease;
    }
    li button,
    .number {
      transition:
        color 0.22s ease,
        border-color 0.22s ease,
        background-color 0.22s ease,
        font-weight 0.22s ease;
    }
    [aria-current] .number {
      animation: activate 0.34s ease-out;
    }
    @keyframes activate {
      from {
        transform: scale(0.86);
      }
      to {
        transform: scale(1);
      }
    }
  }
  li button:is(:hover, [aria-current]) {
    color: var(--accent);
  }
  li button:hover .number {
    border-color: var(--accent);
  }
  [aria-current] {
    font-weight: 550;
  }
  [aria-current] .number {
    background: var(--primary);
    border-color: var(--primary);
    color: white;
  }
  figure {
    grid-area: shop;
    min-width: 0;
    align-self: stretch;
    display: grid;
    grid-template-rows: auto 1fr auto;
    border: 1px solid var(--edge);
    border-radius: 0.75rem;
    background:
      radial-gradient(circle at 1px 1px, var(--line) 0.79px, transparent 1.05px) center/17px 17px,
      var(--paper);
    --pad: clamp(0.875rem, 1.5vw, 1.25rem);
  }
  .toolbar,
  .toolbar > span,
  .reading,
  .reading span {
    display: flex;
    align-items: center;
  }
  .toolbar {
    justify-content: space-between;
    gap: 0.5rem;
    padding: 1rem var(--pad) 0;
  }
  .toolbar > span {
    gap: 0.6rem;
    background: var(--paper);
    font: 0.825rem var(--mono);
    color: var(--text);
  }
  .toolbar button {
    color: var(--accent);
    font-size: 0.8125rem;
    padding-inline: 0.75rem;
    min-inline-size: 8.5rem;
  }
  figcaption {
    border-block-start: 1px solid var(--line);
    border-end-start-radius: inherit;
    border-end-end-radius: inherit;
    background: var(--surface);
    padding: 0.875rem var(--pad) 1rem;
  }
  .reading {
    font-size: 0.83rem;
    color: var(--text);
  }
  .reading span {
    gap: 0.45rem;
  }
  .reading span + span {
    border-inline-start: 1px solid var(--edge);
    padding-inline-start: 1rem;
    margin-inline-start: 1rem;
  }
  strong {
    font: 500 1rem var(--mono);
    color: var(--accent);
  }
  span + span strong {
    color: var(--green);
  }
  .detail {
    display: grid;
    margin-block-start: 0.45rem;
  }
  .detail p {
    grid-area: 1/1;
    visibility: hidden;
    color: var(--muted);
    line-height: 1.55;
    font-size: 0.86rem;
    text-wrap: pretty;
  }
  .intro p:lang(zh-CN),
  .detail p:lang(zh-CN) {
    text-wrap: balance;
  }
  .detail p.current {
    visibility: visible;
  }
  @media (width>=53rem) and (height<52rem) {
    .intro p {
      margin-block-start: 0.625rem;
      line-height: 1.55;
    }
    figcaption {
      padding-block: 0.65rem;
    }
    .toolbar {
      padding-block-start: 0.65rem;
    }
  }
  @media (pointer: coarse) {
    li {
      --item: 2.75rem;
    }
  }
  @media (width<53rem) {
    .story {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas: 'intro' 'process' 'shop';
      gap: 1rem;
    }
    .intro p {
      margin-block-start: 0.625rem;
    }
    .process {
      margin-block-start: 0.375rem;
    }
    ol {
      display: flex;
      justify-content: space-between;
      gap: 0.45rem;
      margin-block-start: 0.375rem;
    }
    li button {
      font-size: 0.825rem;
      gap: 0.5rem;
      min-height: 2.75rem;
    }
    li:not(:last-child)::before,
    .full {
      display: none;
    }
    .short {
      display: inline;
    }
    li .short {
      font-weight: 500;
    }
    .toolbar {
      padding-block-start: 0.75rem;
    }
    .toolbar button {
      min-block-size: 2rem;
      min-inline-size: 4.75rem;
      padding-inline: 0.5rem;
      gap: 0.375rem;
    }
    .number {
      width: 1.25rem;
      height: 1.25rem;
      font-size: 0.695rem;
    }
  }
  @media (width<26rem) {
    .reading,
    li button {
      font-size: 0.775rem;
    }
    .reading span {
      gap: 0.3rem;
    }
    .reading span + span {
      padding-inline-start: 0.55rem;
      margin-inline-start: 0.55rem;
    }
    strong {
      font-size: 0.9rem;
    }
    ol {
      gap: 0.3rem;
    }
    li button {
      gap: 0.375rem;
    }
  }
  @media (width<23.5rem) {
    li {
      flex: 1;
    }
    li button {
      flex-direction: column;
      justify-content: center;
    }
    .reading {
      align-items: stretch;
    }
    .reading span {
      flex-direction: column;
      align-items: start;
    }
  }
</style>
