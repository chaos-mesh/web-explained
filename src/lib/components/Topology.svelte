<script lang="ts">
  import { useText } from '#lib/i18n/context.js'
  import { servicesZh } from '#lib/i18n/text.js'
  import Network from '@lucide/svelte/icons/network'
  import Timer from '@lucide/svelte/icons/timer'
  import CircleCheck from '@lucide/svelte/icons/circle-check'
  import TriangleAlert from '@lucide/svelte/icons/triangle-alert'
  import Info from '@lucide/svelte/icons/info'
  import { diagram } from '#lib/diagrams/diagram.js'
  import { bounds } from '#lib/diagrams/model.js'
  import { services, type Settings } from '#lib/lab/settings.js'
  import type { Sample, Simulation } from '#lib/lab/simulation.js'
  import { baseLatency, oneShot } from '#lib/lab/timeline.js'
  import type { Experiment } from '#lib/lab/catalog.js'
  import Diagram from './Diagram.svelte'

  let {
    point,
    simulation,
    id,
    settings,
    position,
    targets,
  }: {
    point: Sample
    simulation: Simulation
    id: Experiment
    settings: Settings
    position: number | null
    targets?: number[]
  } = $props()
  const t = useText()
  let width = $state(850)
  let height = $state(348)
  let compact = $derived(width < 580)
  let condensed = $derived(!compact && (width < 762 || height < 310))
  let view = $derived(bounds(compact))
  let scene = $derived(
    diagram({ tr: t, id, settings, point, windows: simulation.windows, compact, selecting: !!targets }),
  )
  const started = $derived(simulation.windows.findLast((w) => w.start <= point.time)?.start ?? 0)
  const description = $derived(
    [
      ...scene.nodes.map((n) => n.name + (n.detail ? ' ' + n.detail : '')),
      ...scene.links
        .filter((link) => link.active && link.label)
        .map((link) => [link.label, link.extra].filter(Boolean).join(' ')),
    ].join(t(', ', '、')),
  )
  let phase = $derived(
    targets
      ? t('Selecting targets', '选择目标')
      : point.phase === 'Injected'
        ? oneShot(id)
          ? t('Restarting', '重启中')
          : t('Fault active', '故障生效中')
        : t(point.phase, { Baseline: '基线', Restarting: '重启中', Recovered: '已恢复' }[point.phase]),
  )
  let active = $derived(point.phase === 'Injected' || point.phase === 'Restarting')
  let delay = $derived(settings.latency * (settings.direction === 'both' ? 2 : 1))
  const selectionHint = $derived(
    t(
      'The matching targets are highlighted. No fault has been applied yet.',
      '高亮显示的是选中的目标。此时还没有注入故障。',
    ),
  )
  let showMath = $derived(id === 'network-delay' || id === 'scheduled-delay')
  let notes = $derived([
    ...new Set([
      selectionHint,
      ...simulation.samples.filter((sample) => !showMath || sample.phase !== 'Injected').map((sample) => sample.detail),
    ]),
  ])
  let currentNote = $derived(targets ? selectionHint : point.detail)
  let within = $derived(baseLatency + delay <= settings.timeout)
</script>

<section id="topology" class={['scene', { delayed: point.delayed }]} aria-label={t('Service topology', '服务拓扑')}>
  <div class="status">
    <span class="namespace">
      <Network size={16} />{id === 'remote-cluster' ? 'shop-' + settings.cluster : 'demo-shop'}
    </span>
    <span class={['phase', { active, ok: point.phase === 'Recovered' }]}>{phase}</span>
  </div>
  <div class="drawing" bind:clientWidth={width} bind:clientHeight={height}>
    <svg
      viewBox={'0 0 ' + view.width + ' ' + view.height}
      role="img"
      aria-label={description +
        t('. ', '。') +
        (targets
          ? t(
              'Selected services include ' + targets.map((i) => services[i]).join(', '),
              '已选择' + targets.map((i) => servicesZh[i]).join('、'),
            )
          : point.detail)}
    >
      <Diagram {scene} {compact} {condensed} {position} {started} delayed={point.delayed} />
    </svg>
  </div>
  <!-- Stack the short phase notes in one grid cell. The tallest note reserves
       its space so changing phase never pushes the playhead away from the pointer. -->
  <div class="insight">
    {#each notes as note (note)}
      <div class={['detail', { reserve: note !== currentNote || (showMath && active) }]}><Info size={16} />{note}</div>
    {/each}
    {#if showMath}
      <div class={['calculation', { reserve: !active }]}>
        <div class="math">
          <Timer size={16} />
          <span><b>{baseLatency} ms</b> {t('baseline', '基线')}</span> +
          <span><b class="penalty">{delay} ms</b> {t('delay', '延迟')}</span> =
          <span>
            <b>{baseLatency + delay} ms</b>
            {within ? t('client wait', '客户端等待') : t('round trip', '往返耗时')}
          </span>
        </div>
        <span class={within ? 'ok' : 'fail'}>
          {#if within}<CircleCheck size={15} />{t(
              `Within the ${settings.timeout} ms timeout`,
              `未超过 ${settings.timeout} ms 的超时限制`,
            )}
          {:else}<TriangleAlert size={15} />{t(
              `Timeout at ${settings.timeout} ms`,
              `${settings.timeout} ms 后超时`,
            )}{/if}
        </span>
      </div>
    {/if}
  </div>
</section>

<style>
  .scene {
    grid-area: scene;
    scroll-margin-block-start: var(--header);
    min-height: 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    background:
      radial-gradient(circle at 1px 1px, var(--line) 0.79px, transparent 1.05px) center/17px 17px,
      var(--paper);
    container-type: inline-size;
  }
  .status,
  .namespace,
  .phase,
  .calculation,
  .calculation > span,
  .detail,
  .math {
    display: flex;
    align-items: center;
  }
  .status {
    padding-inline: var(--gutter);
    min-height: var(--bar);
    gap: 1rem;
  }
  .namespace,
  .phase {
    background: var(--paper);
  }
  .namespace {
    gap: 0.55rem;
    color: var(--text);
    font: 400 0.84rem var(--mono);
  }
  .namespace :global(svg) {
    color: var(--quiet);
  }
  .phase {
    border-inline-start: 1px solid var(--edge);
    padding-inline-start: 1rem;
    gap: 0.5rem;
    font-size: 0.8125rem;
    font-weight: 500;
    color: var(--quiet);
  }
  .phase::before {
    content: '';
    height: 7px;
    width: 7px;
    flex: none;
    border-radius: 100%;
    background: currentColor;
  }
  .active {
    color: var(--accent-text);
  }
  .active::before {
    background: var(--accent);
  }
  .delayed .phase.active {
    color: var(--warning);
  }
  .delayed .phase.active::before {
    background: currentColor;
  }
  .ok {
    color: var(--green);
  }
  .drawing {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
    margin-inline: 0.5rem;
  }
  .drawing svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .insight {
    margin: 0.25rem var(--gutter) 1rem;
    min-height: 2.44rem;
    border-radius: var(--radius);
    border: 1px solid var(--line);
    background: var(--surface);
    font-size: 0.82rem;
    color: var(--muted);
    line-height: 1.5;
    display: grid;
    flex: none;
    align-items: center;
    padding: 0.52rem 0.82rem;
  }
  .insight > div {
    grid-area: 1/1;
  }
  .reserve {
    visibility: hidden;
  }
  .calculation {
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.45rem 0.75rem;
  }
  .detail,
  .math {
    gap: 0.7rem;
  }
  .math,
  .math span {
    flex-wrap: wrap;
  }
  .math span {
    display: inline-flex;
    align-items: baseline;
    gap: 0.5rem;
  }
  .math b {
    font: 400 0.8125rem var(--mono);
    color: var(--text);
    white-space: nowrap;
  }
  .math span:last-child b {
    font-weight: 500;
    color: var(--accent-text);
  }
  .math .penalty {
    color: var(--warning);
  }
  .fail {
    color: var(--danger);
  }
  .calculation > span {
    gap: 0.42rem;
  }
  .math :global(svg),
  .detail :global(svg) {
    color: var(--accent);
  }
  .delayed .math :global(svg),
  .delayed .detail :global(svg) {
    color: var(--warning);
  }
  @container (width<43rem) {
    .calculation {
      gap: 0.15rem 0.5rem;
    }
    .math {
      gap: 0.5rem;
    }
    .math span {
      gap: 0.32rem;
    }
  }
  @container (width<30rem) {
    .status {
      gap: 0.75rem;
    }
    .phase {
      padding-inline-start: 0.75rem;
    }
    .insight {
      padding: 0.5rem 0.75rem;
    }
    .detail {
      gap: 0.5rem;
      text-wrap: pretty;
    }
    .math {
      display: grid;
      grid-template-columns: auto 1fr auto 1fr auto 1.1fr;
      width: 100%;
      padding-block-end: 0.25rem;
    }
    .math span {
      display: inline-grid;
      gap: 0;
      justify-items: center;
    }
  }
  @container (width<24rem) {
    .math {
      grid-template-columns: 1fr auto 1fr auto 1.1fr;
      gap: 0.34rem;
      font-size: 0.75rem;
    }
    .math :global(svg) {
      display: none;
    }
    .math b {
      font-size: 0.75rem;
    }
  }
  @media (width<48rem) {
    .status {
      min-height: 2.5rem;
    }
    .drawing {
      flex: none;
      block-size: clamp(14.75rem, min(73vw, 36svh), 21rem);
      margin-inline: 0.15rem;
    }
    .insight {
      margin-bottom: 0.5rem;
    }
  }
  @media (width<48rem) and (height<46rem) {
    .status {
      min-height: 2rem;
    }
    .insight {
      padding-block: 0.25rem;
      font-size: 0.8rem;
      line-height: 1.375;
    }
  }
</style>
