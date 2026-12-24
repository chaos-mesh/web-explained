<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right'
  import Monitor from '@lucide/svelte/icons/monitor'
  import { goto } from '$app/navigation'
  import { onMount } from 'svelte'
  import { routeFor } from '#lib'
  import { useText } from '#lib/i18n/context.js'
  import { sectionsZh } from '#lib/i18n/text.js'
  import { introductoryExperiment, networkDelay, sections, sectionStart } from '#lib/lab/catalog.js'
  import ShopStory from '#lib/components/ShopStory.svelte'
  import SectionArt from '#lib/components/SectionArt.svelte'

  const t = useText()
  const explanations = $derived({
    Experiments: t(
      'Test one fault, such as packet loss or a pod failure.',
      '模拟网络丢包或删除 Pod，观察应用如何应对。',
    ),
    Schedules: t(
      'Repeat a fault at set intervals and compare each recovery.',
      '按固定间隔重复注入故障，比较每次恢复的表现。',
    ),
    Workflows: t(
      'Run faults in sequence or in parallel with health checks.',
      '串行或并行执行实验，并检查服务是否健康。',
    ),
  })

  // Older Network delay links stored the experiment settings on the site root.
  onMount(() => {
    const params = new URLSearchParams(location.search)
    if (networkDelay.fields.some((key) => params.has(key))) {
      void goto(routeFor(networkDelay.id, params.toString() + location.hash), { replace: true })
    }
  })
</script>

<main id="content">
  <ShopStory />

  <section class="explore" aria-labelledby="explore-title">
    <h2 id="explore-title">{t('What can you do with Chaos Mesh?', 'Chaos Mesh 能做什么？')}</h2>
    <div class="sections">
      {#each sections as section (section.title)}
        <a href={routeFor(sectionStart(section))}>
          <SectionArt name={section.title} />
          <div>
            <h3>{t(section.title, sectionsZh[section.title])}<ArrowRight size={16} /></h3>
            <p>{explanations[section.title]}</p>
          </div>
        </a>
      {/each}
    </div>
  </section>

  <div class="start">
    <div>
      <h2>{t('Does it matter which service loses a pod?', '删除不同服务的 Pod，对订单的影响一样吗？')}</h2>
      <p>
        <Monitor size={15} />{t(
          'This simulation runs in your browser. No cluster required.',
          '所有模拟都在浏览器中运行，无需准备集群。',
        )}
      </p>
    </div>
    <a class="launch tap-target" href={routeFor(introductoryExperiment)}>
      {t('Start your first experiment', '开始第一个实验')}
      <ArrowRight size={17} />
    </a>
  </div>
</main>

<style>
  main {
    grid-column: 1/-1;
    inline-size: min(74rem, 100% - 2 * clamp(1.125rem, 4vw, 4rem));
    margin-inline: auto;
    scroll-margin-top: var(--header);
    padding-block: clamp(1rem, 12dvh - 4.375rem, 4rem);
    --space: clamp(1.125rem, 8dvh - 2.5rem, 3rem);
    --heading: clamp(1.16rem, 1rem + 0.42vw, 1.38rem);
    display: grid;
    align-content: start;
    gap: var(--space);
  }
  h2,
  h3 {
    font-weight: 550;
    letter-spacing: -0.026em;
    line-height: 1.35;
  }
  h2 {
    font-size: var(--heading);
    text-wrap: pretty;
  }
  .explore {
    border-block-start: 1px solid var(--line);
    padding-block-start: calc(var(--space) * 0.75);
  }
  .sections {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin-block-start: clamp(0.8125rem, var(--space) * 0.65, 1.5rem);
    --spacing-x: clamp(1rem, 2vw, 2rem);
  }
  .sections a {
    display: grid;
    grid-template-columns: clamp(4.5rem, 6vw, 5.8rem) 1fr;
    align-items: start;
    gap: 1.1rem;
    padding-inline: var(--spacing-x);
  }
  .sections a + a {
    border-inline-start: 1px solid var(--line);
  }
  .sections a:first-child {
    padding-inline-start: 0;
  }
  .sections a:last-child {
    padding-inline-end: 0;
  }
  h3 {
    display: flex;
    gap: 0.55rem;
    align-items: center;
    font-size: 1rem;
    color: var(--ink);
    letter-spacing: -0.016em;
    transition: color 0.15s;
  }
  h3 :global(svg),
  .sections a:is(:hover, :focus-visible) h3 {
    color: var(--accent);
  }
  p {
    font-size: 0.8625rem;
    color: var(--muted);
    line-height: 1.6;
    margin-block-start: 0.38rem;
    text-wrap: pretty;
  }
  .sections p:lang(zh-CN),
  .start h2:lang(zh-CN),
  .start p:lang(zh-CN) {
    text-wrap: balance;
  }
  .start {
    padding: clamp(0.875rem, 4dvh - 0.875rem, 1.375rem) clamp(1.25rem, 2.1vw, 2rem);
    background: color-mix(in srgb, var(--tint) 50%, var(--paper));
    border: 1px solid color-mix(in srgb, var(--pale) 50%, var(--paper));
    border-radius: 0.625rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1.5rem;
  }
  .start h2 {
    font-size: 1.08rem;
    letter-spacing: -0.015em;
  }
  .start p {
    display: flex;
    gap: 0.45rem;
    align-items: center;
    font-size: 0.8125rem;
  }
  .launch {
    display: inline-flex;
    gap: 0.75rem;
    min-block-size: 2.75rem;
    justify-content: center;
    align-items: center;
    background: var(--primary);
    color: white;
    padding: 0.625rem 1.125rem;
    border-radius: var(--radius);
    font-weight: 500;
    flex-shrink: 0;
  }
  .launch:hover {
    background: var(--primary-hover);
  }
  @media (prefers-reduced-motion: no-preference) {
    a :global(svg.lucide-arrow-right) {
      transition: transform 0.18s;
    }
    a:is(:hover, :focus-visible) :global(svg.lucide-arrow-right) {
      transform: translateX(3px);
    }
  }
  @media (53rem<=width<65rem) {
    .sections {
      --spacing-x: 0.875rem;
    }
    .sections a {
      grid-template-columns: 3.625rem 1fr;
      gap: 0.65rem;
    }
  }
  @media (43rem<=width<53rem) {
    .sections a {
      grid-template-columns: 1fr;
      grid-template-rows: 4.5rem auto;
      gap: 0.65rem;
    }
  }
  @media (width<53rem) {
    main {
      max-inline-size: 43rem;
      padding-block: 1.75rem;
      --space: 1.75rem;
    }
    .start {
      flex-direction: column;
      align-items: start;
      gap: 1.125rem;
    }
  }
  @media (width<43rem) {
    .sections {
      grid-template-columns: 1fr;
      gap: 1.3rem;
      margin-block-start: 1.25rem;
    }
    .sections a {
      grid-template-columns: 4.25rem 1fr;
      align-items: center;
      gap: 1rem;
      padding: 0;
    }
    .sections a + a {
      border-inline-start: 0;
    }
    .start p {
      align-items: baseline;
    }
    .start p :global(svg) {
      align-self: start;
      margin-block-start: 0.18rem;
    }
    .launch {
      width: 100%;
      min-block-size: 2.5rem;
      padding: 0.5rem;
    }
  }
</style>
