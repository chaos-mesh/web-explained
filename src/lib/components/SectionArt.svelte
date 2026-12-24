<script lang="ts">
  import type { Lab } from '#lib/lab/catalog.js'
  import Glyph from './Glyph.svelte'

  let { name }: { name: Lab['section'] } = $props()
</script>

<svg viewBox="0 0 104 84" aria-hidden="true">
  {#if name === 'Experiments'}
    <Glyph icon="pod" x={31} y={42} size={65} />
    <g stroke="var(--accent)" stroke-width="1.9" stroke-linecap="round" fill="none">
      <circle cx="82" cy="42" r="14" fill="var(--paper)" />
      <circle cx="82" cy="42" r="6.8" />
      <path d="M82 24v8m0 20v8M64 42h8m20 0h8" />
    </g>
  {:else if name === 'Schedules'}
    <Glyph icon="clock" x={52} y={32} size={67} />
    <path d="M12 75H92" stroke="var(--accent)" stroke-width="1.5" />
    {#each [21, 52, 83] as x (x)}
      <circle cx={x} cy="75" r="4" fill="var(--paper)" stroke="var(--accent)" stroke-width="2" />
    {/each}
  {:else}
    <path
      d="M36 42H49V20H65M49 42V64H65"
      fill="none"
      stroke="var(--accent)"
      stroke-width="1.7"
      stroke-linejoin="round"
    />
    <circle cx="49" cy="42" r="3.4" fill="var(--accent)" />
    <Glyph icon="pod" x={17} y={42} size={37} />
    <Glyph icon="pod" x={84} y={20} size={37} />
    <Glyph icon="pod" x={84} y={64} size={37} />
  {/if}
</svg>

<style>
  svg {
    inline-size: 100%;
    max-inline-size: 5.8rem;
    max-block-size: 100%;
  }
</style>
