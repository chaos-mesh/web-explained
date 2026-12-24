<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion'
  import { badgeSize, labelWidth, type Connection, type Scene } from '#lib/diagrams/model.js'
  import Glyph from './Glyph.svelte'
  import Traffic from './Traffic.svelte'
  let {
    scene,
    compact,
    condensed,
    position,
    started,
    delayed,
  }: {
    scene: Scene
    compact: boolean
    condensed: boolean
    position: number | null
    started: number
    delayed: boolean
  } = $props()

  const clock = $derived(prefersReducedMotion.current ? null : position)
  const small = $derived(compact ? 12.25 : condensed ? 12.75 : 11)

  function linkStatus(link: Connection) {
    const warning = link.active && delayed && !link.blocked
    const failure = link.blocked || ['loss', 'corrupt', 'error', 'wrong-address'].includes(link.effect ?? '')
    return { active: link.active, blocked: link.blocked, warning, failure, destructive: failure && !!link.effect }
  }
</script>

<g class="diagram" text-anchor="middle">
  {#each scene.boxes as b, i (i)}
    <g class={['frame', { solid: b.solid }]}>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="14" />
      <text
        x={b.x + (compact ? 11 : 16)}
        y={b.y + (compact ? 20 : 23)}
        font-size={compact ? 11.25 : condensed ? 12 : 10.5}
        text-anchor="start"
      >
        <tspan fill="var(--text)" letter-spacing="1.05">{b.title}</tspan>
        {#if b.detail}<tspan dx="9">{b.detail}</tspan>{/if}
      </text>
      {#if b.stat}<text x={b.x + b.w - 15} y={b.y + (compact ? 20 : 23)} text-anchor="end" font-size={small}>
          {b.stat}
        </text>{/if}
    </g>
  {/each}
  {#each scene.links as link, i (i)}
    <g class={['link', linkStatus(link)]}>
      {#if link.elbow}
        <path
          fill="none"
          d={`M${link.x1 - link.elbow} ${link.y1} H${link.x1 - 6} q6 0 6 6 V${link.y2 - 6} q0 6 -6 6 h${6 - link.elbow}`}
        />
      {:else}
        <line x1={link.x1} x2={link.x2} y1={link.y1} y2={link.y2} class={{ dotted: !link.active && !link.solid }} />
      {/if}
      {#if !link.effect && !link.blocked && !link.quiet && clock !== null}
        <line
          class="packet"
          x1={link.x1}
          x2={link.x2}
          y1={link.y1}
          y2={link.y2}
          stroke-dashoffset={clock * (link.direction === 'from' ? 36 : -36)}
        />
      {/if}
    </g>
    {#if link.effect && !link.quiet}
      <Traffic {link} elapsed={clock === null ? 0 : clock - started} />
    {/if}
  {/each}
  {#each scene.nodes as item, i (i)}
    <g class="device">
      {#if item.selected}
        <rect
          x={item.x - item.size / 2 - 4}
          y={item.y - item.size / 2 - 4}
          width={item.size + 8}
          height={item.size + 8}
          fill="var(--tint)"
          stroke="var(--accent)"
          stroke-width="1.25"
          rx="10"
        />
      {/if}
      <Glyph icon={item.icon} x={item.x} y={item.y} size={item.size} dim={item.dim} clockSeconds={item.clockSeconds} />
      <text x={item.x} y={item.base} font-size={condensed ? 17.25 : 15.25} class="name">{item.name}</text>
      {#if item.detail}
        <g transform={'translate(' + item.x + ' ' + (item.base + 17) + ')'} class={item.tone}>
          {#if item.tone}
            <circle cx={(-labelWidth(item.detail) * small) / 2 - 5} cy="-4" r="3" />
          {/if}
          <text x={item.tone ? 5 : 0} font-size={small}>{item.detail}</text>
        </g>
      {/if}
      {#if item.fill !== undefined}
        {const gap = $derived(compact ? 11 : 15.5)}
        <g transform={'translate(' + (item.x - 5 * gap + 1.5) + ' ' + (item.base + 32) + ')'}>
          {#each Array(10).keys() as k (k)}
            <rect x={k * gap} width={gap - 3} height="7" rx="1.75" fill="var(--line)" />
            <rect
              x={k * gap}
              width={(gap - 3) * Math.max(0, Math.min(1, item.fill * 10 - k))}
              height="7"
              rx="1.75"
              fill="var(--accent)"
            />
          {/each}
        </g>
      {/if}
    </g>
  {/each}
  {#each scene.links as link, i (i)}
    {#if link.label}
      {const size = $derived(badgeSize(link, small))}
      {const corrupt = $derived(link.effect === 'corrupt')}
      <g class={['badge', linkStatus(link)]} transform={'translate(' + link.x + ' ' + link.y + ')'}>
        <rect
          x={-size.width / 2}
          y={-size.height / 2}
          width={size.width}
          height={size.height}
          rx={Math.min(12, size.height / 2)}
        />
        {#if link.active}
          <g class="symbol" transform={`translate(${-size.width / 2 + size.padding + (link.effect ? 5.5 : 3)} 0)`}>
            {#if link.effect === 'duplicate'}
              <path d="M-5 2V-5H2M-2 -2H5V5H-2Z" />
            {:else if link.effect === 'partition'}
              <path d="M-4 5L-1 -5M1 5L4 -5" />
            {:else if link.effect === 'bandwidth'}
              <path d="M-5 4V2M-1 4V-1M3 4V-5" stroke-width="2.3" />
            {:else if link.effect === 'delay' || link.effect === 'netem'}
              <circle r="5" /><path d="M0 -2.6V0L2 1.2" />
            {:else if corrupt}
              <path d="M-2 -5L-4 -1L-1 1L-3 5M3 -5L1 -1L4 1L2 5" />
            {:else if link.effect}
              <path d="M-3.6 -3.6L3.6 3.6M-3.6 3.6L3.6 -3.6" />
            {:else}
              <circle r="3.1" fill="currentColor" stroke="none" />
            {/if}
          </g>
        {/if}
        <text x={size.icon / 2} y={small * 0.335 - (link.extra || corrupt ? 7 : 0)} font-size={small}>
          {link.label}
        </text>
        {#if corrupt}
          <text class="bits" x={size.icon / 2} y={small * 0.335 + 7} font-size={small}>
            1011 → 10<tspan class="flip">0</tspan>1
          </text>
        {:else if link.extra}
          <text x={size.icon / 2} y={small * 0.335 + 7} font-size={small}>{link.extra}</text>
        {/if}
      </g>
    {/if}
  {/each}
</g>

<style>
  .diagram {
    --wire: color-mix(in srgb, var(--quiet) 58%, var(--paper));
    --outline: color-mix(in srgb, var(--quiet) 37%, var(--paper));
    fill: var(--quiet);
    font-family: var(--mono);
    pointer-events: none;
  }
  .frame rect {
    fill: var(--paper);
    fill-opacity: 0.94;
    stroke: var(--wire);
    stroke-dasharray: 5 5;
  }
  .solid rect {
    fill: color-mix(in srgb, var(--surface) 50%, var(--soft));
    fill-opacity: 1;
    stroke: var(--outline);
    stroke-dasharray: none;
  }
  .name {
    font-family: var(--font-sans);
    font-weight: 500;
    letter-spacing: -0.28px;
    fill: var(--ink);
  }
  .good {
    fill: var(--green);
  }
  .accent {
    fill: var(--accent);
  }
  .danger {
    fill: var(--danger);
  }
  .link {
    stroke: var(--wire);
    stroke-width: 1.05;
    stroke-linecap: round;
  }
  .link.active {
    stroke: var(--ink);
    stroke-width: 1.35;
  }
  .dotted {
    stroke-dasharray: 1.6 3.7;
  }
  .link.blocked {
    stroke-dasharray: 4 4;
  }
  .packet {
    stroke: var(--accent);
    stroke-width: 3.5;
    stroke-dasharray: 1 52;
    opacity: 0.82;
  }
  .badge rect {
    fill: var(--paper);
    stroke: var(--outline);
  }
  .badge.active rect {
    stroke: var(--text);
    stroke-width: 1.15;
  }
  .badge.active {
    fill: var(--ink);
  }
  .symbol {
    color: var(--accent);
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .badge.failure .symbol {
    color: var(--danger);
  }
  .badge.destructive,
  .badge.failure .bits .flip {
    fill: var(--danger);
  }
  .badge.destructive rect {
    fill: var(--alert-bg);
    stroke: var(--danger);
  }
  .bits {
    fill: var(--muted);
  }
  .bits .flip {
    font-weight: 700;
    text-decoration: underline;
  }
  .badge.warning {
    fill: var(--warning);
  }
  .badge.warning .symbol {
    color: var(--warning);
  }
  .badge.warning rect {
    fill: var(--warning-bg);
    stroke: var(--warning);
  }
</style>
