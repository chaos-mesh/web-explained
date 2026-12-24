<script lang="ts">
  import type { Sample } from '#lib/lab/simulation.js'
  import Glyph from './Glyph.svelte'
  import { useText } from '#lib/i18n/context.js'
  const t = useText()

  let {
    point,
    playing,
    count,
    deleted,
  }: {
    point: Sample
    playing: boolean
    count: number
    deleted: boolean
  } = $props()
</script>

<div class="drawing">
  <svg
    viewBox="0 0 600 304"
    role="img"
    aria-label={t(
      'Storefront sends orders through Checkout to Inventory. ' +
        point.ready +
        ' of ' +
        count +
        ' Checkout pods are ready.',
      '商城前台通过结账服务查询库存。结账服务共 ' + count + ' 个 Pod，已就绪 ' + point.ready + ' 个。',
    )}
    class={{ playing }}
  >
    <rect x="35" y="98" width="99" height="111" fill="var(--paper)" />
    <rect x="471" y="102" width="86" height="102" fill="var(--paper)" />
    <rect x="214" y="6" width="172" height="292" rx="13" class="group" />
    <text x="300" y="30">{t('Checkout', '结账服务')}</text>

    {#each Array(count).keys() as index (index)}
      {const y = $derived(68 + index * 85)}
      {const offline = $derived(index >= point.ready)}
      {const removed = $derived(offline && deleted)}
      {const replacement = $derived(index === count - 1 && !deleted && point.phase !== 'Baseline')}
      {const status = $derived(
        removed
          ? t('Deleted', '已删除')
          : offline
            ? t('Starting', '启动中')
            : replacement
              ? t('New pod', '新 Pod')
              : t('Ready', '就绪'),
      )}
      {const path = $derived('M120 153L279 ' + y + 'M321 ' + y + 'L476 153')}
      <g class={{ offline, removed }}>
        <path d={path} class="wire" />
        {#if !offline}
          <path d={path} class="packet" style:animation-delay={index * -0.63 + 's'} />
        {/if}
        <Glyph icon="pod" x={300} {y} size={58} dim={removed} />
        {#if removed}
          <g transform={'translate(319 ' + (y - 13) + ')'}>
            <circle r="10" fill="var(--danger)" />
            <path
              stroke="var(--paper)"
              stroke-width="2"
              stroke-linecap="round"
              d="M-3.5 -3.5L3.5 3.5M3.5 -3.5L-3.5 3.5"
            />
          </g>
        {/if}
        <text class="status" x="300" y={y + 45}>{status}</text>
      </g>
    {/each}

    <Glyph icon="browser" x={86} y={153} size={106} />
    <text x="86" y="228">{t('Storefront', '商城前台')}</text>
    <Glyph icon="db" x={514} y={153} size={101} />
    <text x="514" y="228">{t('Inventory', '库存服务')}</text>
  </svg>
</div>

<style>
  .drawing {
    display: grid;
    place-items: center;
    margin-block: 0.375rem 1rem;
    container-type: inline-size;
  }
  svg {
    width: 100%;
    max-height: 19rem;
    text-anchor: middle;
    fill: var(--ink);
    font: 500 16px var(--font-sans);
    letter-spacing: -0.015em;
    --wire: color-mix(in srgb, var(--quiet) 65%, var(--paper));
  }
  .group {
    stroke: var(--wire);
    fill: var(--surface);
    stroke-dasharray: 5 4;
  }
  .wire {
    stroke: var(--wire);
    stroke-width: 1.25;
    stroke-linecap: round;
    stroke-dasharray: 2 3.8;
  }
  .offline .wire {
    opacity: 0.23;
  }
  .status {
    font: 12.5px var(--mono);
    fill: var(--green);
  }
  .offline .status {
    fill: var(--accent);
  }
  .removed .status {
    fill: var(--danger);
  }
  .packet {
    display: none;
  }
  @media (prefers-reduced-motion: no-preference) {
    .packet {
      display: inline;
      stroke: var(--accent);
      stroke-width: 4;
      stroke-linecap: round;
      stroke-dasharray: 1 60;
      animation: traffic 1.15s linear infinite;
    }
    svg:not(.playing) .packet {
      animation-play-state: paused;
    }
    .wire {
      transition: opacity 0.24s;
    }
  }
  @keyframes traffic {
    to {
      stroke-dashoffset: -61;
    }
  }
  @media (width>=53rem) and (height<57rem) {
    svg {
      max-height: clamp(15rem, 36dvh - 1.25rem, 19rem);
      font-size: 18px;
    }
    .status {
      font-size: 14px;
    }
  }
  @container (width<33rem) {
    svg {
      font-size: 19px;
    }
    .status {
      font-size: 15px;
    }
  }
  @container (width<26rem) {
    svg {
      font-size: 21px;
    }
    .status {
      font-size: 18px;
    }
  }
  @container (width<23rem) {
    svg {
      font-size: 24px;
    }
    .status {
      font-size: 22px;
    }
  }
</style>
