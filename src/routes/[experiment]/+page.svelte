<script lang="ts">
  import Workbench from '#lib/components/Workbench.svelte'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()
  let lab = $derived(data.lab)
</script>

<main id="content">
  {#key lab.id}
    <Workbench {lab} />
  {/key}
</main>

<style>
  main {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: var(--tracks);
    grid-template-columns: subgrid;
    min-inline-size: 0;
    scroll-margin-top: var(--header);
    grid-template-areas: 'lesson scene manifest' 'lesson results events';
    grid-template-rows: minmax(24rem, 1fr) clamp(15.5rem, 35dvh, 22rem);
  }
  @media (min-width: 74rem) {
    main {
      block-size: max(41.75rem, calc(100dvh - var(--bar)));
    }
  }
  @media (48rem<=width<74rem) {
    main {
      grid-template-areas: 'lesson scene scene' 'lesson results results' 'manifest manifest events';
      grid-template-rows: clamp(26rem, 55dvh, 32rem) clamp(17rem, 34dvh, 23rem) auto;
    }
  }
  @media (width<48rem) {
    main {
      grid-template-areas: 'heading' 'scene' 'results' 'steps' 'playback' 'events' 'manifest';
      grid-template-rows: auto;
      align-content: start;
    }
  }
</style>
