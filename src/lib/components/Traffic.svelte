<script lang="ts">
  import type { Scene } from '#lib/diagrams/model.js'
  import { packets } from '#lib/diagrams/traffic.js'

  let { link, elapsed }: { link: Scene['links'][number]; elapsed: number } = $props()
  const length = $derived(Math.hypot(link.x2 - link.x1, link.y2 - link.y1))
  const angle = $derived((Math.atan2(link.y2 - link.y1, link.x2 - link.x1) * 180) / Math.PI)
  const both = $derived(link.direction === 'both')
  const short = $derived(length < 100)
  const stream = $derived(packets(link, elapsed, short))
  const rejecting = $derived(stream.some((p) => p.opacity > 0 && (p.rejected || p.damaged)))
  const inset = $derived(Math.min(18, length * 0.16))
</script>

{#snippet packet()}
  <rect x="-8" y="-5" width="16" height="10" rx="2" />
  <path d="M-4 -1.7v3.4M0 -1.7v3.4M4 -1.7v3.4" />
{/snippet}

<g class="traffic" data-effect={link.effect} transform={`translate(${link.x1} ${link.y1}) rotate(${angle})`}>
  {#if link.effect === 'partition'}
    <g class="failed" transform={`translate(${length / 2} 0)`}>
      <path d="M-6 0H6" stroke="var(--paper)" stroke-width="6" />
      <path d="M-6 9L-1 -9M1 9L6 -9" stroke-width="2.6" />
    </g>
  {:else if link.effect === 'bandwidth'}
    <path class="slow" transform={`translate(${length / 2} 0)`} d="M-24 -12L-9 -7H9L24 -12M-24 12L-9 7H9L24 12" />
  {/if}
  {#each both ? [false, true] : [link.direction === 'from'] as reverse (reverse)}
    <g transform={reverse ? `translate(${length} 0) rotate(180)` : undefined}>
      <g transform={both ? `translate(0 ${short ? 5.5 : 7})` : undefined}>
        {#each stream as p, i (i)}
          {const x = $derived(inset + (length - 2 * inset) * p.progress)}
          {#if p.opacity > 0}
            <g
              class={['unit', { slow: p.slow, failed: p.damaged || p.rejected || link.effect === 'wrong-address' }]}
              opacity={p.opacity}
              transform={`translate(${x} 0) scale(${short ? 0.75 : 1})`}
            >
              {#if p.rejected}
                <path d="M-9 -6l3 4M-10 3l3 1M-4 -7l1 2M-4 7l1 -2" />
              {:else if p.damaged}
                <g class="damaged">
                  <path
                    d="M-2 -6H-8Q-10 -6 -10 -4V2Q-10 4 -8 4H-4L-1 0L-5 -2Z M4 -4H8Q10 -4 10 -2V4Q10 6 8 6H2L5 2L1 0Z"
                  />
                  <path d="M-7 -3v4M7 -1v4" />
                </g>
              {:else}
                {#if p.copy}
                  <g class="copy" opacity={p.copy} transform={`translate(${-6 * p.copy} ${14 * p.copy})`}>
                    {@render packet()}
                  </g>
                {/if}
                {@render packet()}
              {/if}
            </g>
          {/if}
        {/each}
        {#if rejecting}
          {const stop = $derived(link.effect === 'corrupt' ? length - inset : length / 2)}
          <g class="reject" transform={`translate(${stop} 0) rotate(${-angle}) scale(${short ? 0.76 : 1})`}>
            <circle r="7" />
            <path d="M-2.5 -2.5L2.5 2.5M-2.5 2.5L2.5 -2.5" />
          </g>
        {/if}
      </g>
    </g>
  {/each}
</g>

<style>
  .traffic {
    color: var(--accent);
    stroke: currentColor;
    fill: none;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .unit rect {
    fill: var(--paper);
  }
  .damaged path:first-child {
    fill: var(--alert-bg);
  }
  .copy rect {
    fill: var(--tint);
    stroke-dasharray: 2.5 2.5;
  }
  .slow {
    color: var(--warning);
  }
  .slow rect {
    fill: var(--warning-bg);
  }
  .failed {
    color: var(--danger);
  }
  .reject circle {
    fill: var(--danger);
    stroke: var(--paper);
  }
  .reject path {
    stroke: var(--paper);
  }
</style>
