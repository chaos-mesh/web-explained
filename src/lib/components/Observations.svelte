<script lang="ts">
  import { useText } from '#lib/i18n/context.js'
  import type { Simulation, Sample } from '#lib/lab/simulation.js'

  let {
    simulation,
    point,
    position,
    pod,
    instant,
    scrubbing = $bindable(),
    seek,
  }: {
    simulation: Simulation
    point: Sample
    position: number
    pod: boolean
    instant: boolean
    scrubbing: boolean
    seek: (t: number) => void
  } = $props()
  const tr = useText()
  let success = $state(false)
  let key: 'success' | 'ready' | 'latency' = $derived(success ? 'success' : pod ? 'ready' : 'latency')
  let width = $state(800)
  let height = $state(155)
  let inspect = $state<number | null>(null)
  let focus = $derived(inspect === null ? point : (simulation.samples[Math.floor(inspect)] ?? point))
  let values = $derived(simulation.samples.map((sample) => sample[key]))
  let unit = $derived(success ? '%' : pod ? '' : ' ms')
  const minimum = $derived(Math.min(...values))
  const maximum = $derived(Math.max(...values))
  const interval = $derived(maximum <= 125 ? 50 : maximum <= 400 ? 100 : 250)
  const max = $derived(success ? 100 : pod ? values[0] : Math.ceil(maximum / interval) * interval)
  let tickStep = $derived(success ? 50 : pod ? 1 : interval)
  let ticks = $derived(Array.from({ length: max / tickStep + 1 }, (_, i) => i * tickStep))
  let times = $derived.by(() => {
    const { total } = simulation
    const count = Math.min(8, Math.max(3, Math.floor((width - 80) / 58)))
    const step = [1, 2, 5, 10, 15, 20, 30, 60].find((n) => n * count >= total) ?? 60
    const marks: number[] = []
    // Leave room for the exact end time when a run finishes between ticks.
    for (let t = 0; t < total - step / 2; t += step) marks.push(t)
    return [...marks, total]
  })
  let left = $derived(width < 400 ? 54 : 66)
  let right = $derived(width - 16)
  let bottom = $derived(height - 32)
  const y = (n: number) => bottom - ((bottom - 12) * n) / max
  const x = (t: number) => left + ((right - left) * t) / simulation.total
  // Only draw the corners of the step chart. Most samples lie on a plateau.
  const path = $derived.by(() => {
    let d = 'M' + left + ' ' + y(values[0])
    for (let i = 1; i < values.length; i++) {
      if (values[i] !== values[i - 1]) d += 'H' + x(i) + 'V' + y(values[i])
    }
    return d + 'H' + right
  })
  function hover(e: PointerEvent) {
    if (e.buttons || e.pointerType === 'touch') return
    const bounds = (e.currentTarget as HTMLInputElement).getBoundingClientRect()
    const progress = (e.clientX - bounds.left - 8) / (bounds.width - 16)
    inspect = Math.min(simulation.total, Math.max(0, progress * simulation.total))
  }
  function stepTime(e: KeyboardEvent) {
    const seconds: Record<string, number> = {
      ArrowLeft: -1,
      ArrowDown: -1,
      ArrowUp: 1,
      ArrowRight: 1,
      PageDown: -5,
      PageUp: 5,
    }
    if (!Object.hasOwn(seconds, e.key)) return
    e.preventDefault()
    inspect = null
    seek(point.time + seconds[e.key])
  }
</script>

<section class="observations" aria-label={tr('Simulated metrics', '模拟指标')}>
  <div class="readings">
    <button type="button" class="tap-target" aria-pressed={!success} onclick={() => (success = false)}>
      {#if pod}{tr('Ready pods', '就绪 Pod')} <strong>{focus.ready} / {simulation.samples[0].ready}</strong>
      {:else}{tr('Client wait', '客户端等待')}
        <strong class={focus.delayed ? (focus.success ? 'warning' : 'failed') : undefined}>
          {focus.latency} ms
        </strong>{/if}
    </button>
    <button type="button" class="tap-target" aria-pressed={success} onclick={() => (success = true)}>
      {tr('Success rate', '成功率')} <strong class={focus.success < 100 ? 'failed' : 'ok'}>{focus.success}%</strong>
    </button>
    <span class="legend">{instant ? tr('Restart window', '重启时段') : tr('Fault window', '故障时段')}</span>
  </div>
  <div class="plot" bind:clientWidth={width} bind:clientHeight={height}>
    <svg
      width="100%"
      height="100%"
      viewBox={'0 0 ' + width + ' ' + height}
      role="img"
      aria-label={tr(
        key +
          ' at ' +
          focus.time +
          ' seconds, ' +
          focus[key] +
          unit +
          '. Baseline ' +
          values[0] +
          unit +
          '. Minimum ' +
          minimum +
          unit +
          ', maximum ' +
          maximum +
          unit +
          '.',
        `第 ${focus.time} 秒，${success ? '成功率' : pod ? '就绪 Pod 数' : '客户端等待时间'}为 ${focus[key]}${unit}。基线 ${values[0]}${unit}，最小值 ${minimum}${unit}，最大值 ${maximum}${unit}。`,
      )}
    >
      <defs>
        <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="var(--accent)" stop-opacity=".15" />
          <stop offset="1" stop-color="var(--accent)" stop-opacity=".025" />
        </linearGradient>
      </defs>
      {#each simulation.windows as w, i (i)}
        {#if !i || w.start !== simulation.windows[i - 1].start}
          <rect
            x={x(w.start)}
            y="6"
            height={bottom - 6}
            width={x(w.end) - x(w.start)}
            fill="var(--tint)"
            opacity=".36"
          />
          {#each [w.start, w.end] as t (t)}
            <line x1={x(t)} x2={x(t)} y1="6" y2={bottom} stroke="var(--pale)" stroke-dasharray="3 4" />
          {/each}
        {/if}
      {/each}
      {#each ticks as tick (tick)}
        <line
          x1={left}
          y1={y(tick)}
          x2={right}
          y2={y(tick)}
          stroke="var(--line)"
          stroke-dasharray={tick ? '3 4' : 'none'}
        />
        <text text-anchor="end" x={left - 11} y={y(tick) + 4}>{tick}{unit}</text>
      {/each}
      {#each times as t (t)}
        <text class={{ selected: t === focus.time }} text-anchor="middle" x={x(t)} y={bottom + 23}>{t}s</text>
      {/each}
      <path d={path + 'V' + bottom + 'H' + left + 'Z'} fill="url(#area)" />
      <path d={path} fill="none" stroke="var(--accent)" stroke-width="2.1" stroke-linejoin="round" />
      <g class="playhead" transform={'translate(' + x(position) + ' 0)'}>
        <line y1="6" y2={bottom} stroke="var(--accent)" opacity=".8" />
        <circle cy={y(point[key])} r="5.3" fill="var(--accent)" stroke="var(--paper)" stroke-width="2" />
      </g>
      {#if inspect !== null}
        <line x1={x(inspect)} x2={x(inspect)} y1="6" y2={bottom} stroke="var(--quiet)" stroke-dasharray="3 3" />
        <circle cx={x(inspect)} cy={y(focus[key])} r="3.5" fill="var(--paper)" stroke="var(--quiet)" />
        <g
          transform={'translate(' +
            Math.min(right - 18, Math.max(left + 18, x(inspect))) +
            ' ' +
            (y(focus[key]) < 38 ? y(focus[key]) + 22 : y(focus[key]) - 20) +
            ')'}
        >
          <rect x="-19" y="-10" width="38" height="20" fill="var(--ink)" rx="4" />
          <text style="fill:var(--paper)" text-anchor="middle" y="4">{focus.time}s</text>
        </g>
      {/if}
    </svg>
    <input
      class="scrubber"
      type="range"
      min="0"
      max={simulation.total}
      step="any"
      value={position}
      aria-label={tr('Simulation time', '模拟时间')}
      aria-valuetext={point.time + tr(' seconds', ' 秒')}
      style:inset-inline-start={left - 8 + 'px'}
      style:width={right - left + 16 + 'px'}
      onkeydown={stepTime}
      onpointerdown={(e) => {
        inspect = null
        if (e.button === 0) scrubbing = true
      }}
      onpointermove={hover}
      onpointerleave={() => (inspect = null)}
      onpointerup={() => (scrubbing = false)}
      onpointercancel={() => (scrubbing = false)}
      oninput={(e) => {
        inspect = null
        seek(e.currentTarget.valueAsNumber)
      }}
    />
  </div>
</section>

<style>
  .observations {
    container-type: inline-size;
    padding: 0 var(--gutter) 0.55rem;
    min-inline-size: 0;
    display: grid;
    grid-template-rows: auto minmax(8rem, 1fr);
  }
  .readings,
  .readings button,
  .legend {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
  }
  .readings {
    gap: 0.25rem 1.2rem;
    padding-block: 0.675rem 0.45rem;
  }
  .readings button {
    gap: 0.65rem;
    color: var(--text);
    font-size: 0.87rem;
    min-height: 1.7rem;
  }
  .readings button + button {
    border-inline-start: 1px solid var(--line);
    padding-inline-start: 1.2rem;
  }
  .readings strong {
    font: 500 1rem var(--mono);
    letter-spacing: -0.02em;
  }
  .readings :where(button[aria-pressed='true']) strong,
  .readings button:hover {
    color: var(--accent);
  }
  .readings .warning {
    color: var(--warning);
  }
  .readings .ok {
    color: var(--green);
  }
  .readings .failed {
    color: var(--danger);
  }
  .legend {
    margin-inline-start: auto;
    gap: 0.5rem;
    font-size: 0.81rem;
    color: var(--muted);
  }
  .legend::before {
    content: '';
    width: 13px;
    height: 11px;
    border-radius: 2px;
    background: var(--tint);
    border: 1px solid color-mix(in srgb, var(--pale) 60%, var(--tint));
  }
  .plot {
    position: relative;
    min-width: 0;
    min-height: 0;
  }
  .plot svg {
    position: absolute;
    inset: 0;
    overflow: visible;
  }
  .plot:has(:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  text {
    font: 11.5px var(--mono);
    fill: var(--quiet);
  }
  .selected {
    fill: var(--accent);
    font-weight: 500;
  }
  .scrubber {
    position: absolute;
    top: 0;
    height: 100%;
    appearance: none;
    opacity: 0;
    cursor: crosshair;
    touch-action: pan-y;
  }
  .scrubber::-webkit-slider-thumb {
    appearance: none;
    width: 16px;
    height: 16px;
  }
  .scrubber::-moz-range-thumb {
    width: 16px;
    height: 16px;
    border: 0;
  }
  @container (width<34rem) {
    .legend {
      display: none;
    }
    .readings {
      column-gap: 0.95rem;
    }
    .readings button + button {
      padding-inline-start: 0.95rem;
    }
  }
  @container (width<24rem) {
    .readings button {
      display: grid;
      gap: 0.1rem;
      font-size: 0.78rem;
      text-align: left;
      padding-inline-end: 0.5rem;
    }
    .readings button + button {
      padding-inline-start: 1.25rem;
    }
    .readings strong {
      font-size: 0.91rem;
    }
    text {
      font-size: 10.5px;
    }
  }
  @media (width<48rem) {
    .observations {
      grid-template-rows: auto minmax(7rem, 1fr);
      padding-block-end: 0.25rem;
    }
  }
  @media (width<48rem), (pointer: coarse) {
    .readings {
      min-block-size: 2.75rem;
      padding-block: 0.25rem;
    }
  }
</style>
