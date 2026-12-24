<script lang="ts">
  import { sheet, type Device } from '#lib/diagrams/model.js'
  let {
    icon,
    x,
    y,
    size,
    dim = false,
    clockSeconds,
  }: { icon: Device['icon']; x: number; y: number; size: number; dim?: boolean; clockSeconds?: number } = $props()
</script>

<g class={['art', { dim }]} transform={'translate(' + x + ' ' + y + ')'}>
  {#if icon === 'clock' || icon === 'file' || icon === 'method'}
    <g
      transform={'scale(' + size / 100 + ')'}
      stroke="#1c2025"
      stroke-width="1.35"
      stroke-linejoin="round"
      fill="#f6f7f8"
    >
      {#if icon === 'clock'}
        <g transform="translate(0 -1) skewY(-8) scale(.92 1)">
          <circle cx="5" cy="2" r="42" fill="#b9babb" />
          <circle cx="-2" r="42" />
          <circle cx="-2" r="36" fill="white" />
          {#each [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330] as angle (angle)}
            <path d="M-2 -31v5" transform={'rotate(' + angle + ' -2 0)'} />
          {/each}
          <path
            d="M-2 -21V0"
            transform={'rotate(' + (clockSeconds ?? 0) / 10 + ' -2 0)'}
            fill="none"
            stroke-width="3"
          />
          <path d="M-2 0L15 10" stroke-width="3" />
          <path
            d="M-2 0V-26"
            transform={'rotate(' + (clockSeconds === undefined ? 230 : clockSeconds * 6) + ' -2 0)'}
            stroke="#154beb"
            stroke-width="2"
          />
          <circle cx="-2" r="3" fill="#154beb" stroke="none" />
        </g>
      {:else if icon === 'file'}
        <path d="M-32 -38L-20 -44 14 -35 34 -11 34 38 22 44 -32 29Z" fill="#ced1d4" />
        <path d="M-32 -38L3 -29 22 -5 22 44 -32 29Z" />
        <path d="M3 -29L3 -10 22 -5 34 -11 14 -35Z" fill="#d5d7d9" />
        <path d="M3 -29L14 -35M-21 -4L10 4M-21 4L10 12M-21 12L2 18" />
        <path d="M-21 -16l13 3" stroke="#154beb" stroke-width="4" />
      {:else}
        <path d="M-43 -25L-33 -32 43 -12 43 27 33 34 -43 14Z" fill="#d1d4d9" />
        <g transform="translate(-5 4) skewY(15)">
          <rect x="-38" y="-25" width="76" height="50" rx="2" />
          <path d="M-38 -15H38M-32 -20H-20" />
          <path d="M-13 -6L-23 2 -13 10M13 -6L23 2 13 10" fill="none" stroke-width="2.8" />
          <path d="M4 -9L-4 14" stroke="#154beb" stroke-width="3.4" />
        </g>
      {/if}
    </g>
  {:else}
    {const crop = $derived(sheet[icon])}
    <g
      transform={'scale(' +
        size / Math.max(crop[2], crop[3]) +
        ') translate(' +
        -(crop[0] + crop[2] / 2) +
        ' ' +
        -(crop[1] + crop[3] / 2) +
        ')'}
    >
      <use clip-path={'url(#crop-' + icon + ')'} href="#devices" />
    </g>
  {/if}
</g>

<style>
  .art {
    mix-blend-mode: multiply;
    transition: opacity 0.22s;
  }
  .dim {
    opacity: 0.42;
  }
  :global([data-theme='dark']) .art {
    mix-blend-mode: screen;
    filter: invert(1) hue-rotate(180deg) brightness(1.35);
  }
</style>
