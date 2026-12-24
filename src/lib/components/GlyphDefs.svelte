<script lang="ts">
  import art from '#lib/assets/infra.webp'
  import { sheet } from '#lib/diagrams/model.js'
</script>

<!-- The workbench and the overview illustrations share one sprite per document. -->
<svg aria-hidden="true" class="absolute" width="0" height="0">
  <defs>
    <image id="devices" href={art} width="1448" height="1086" />
    {#each Object.entries(sheet) as [name, crop] (name)}
      <clipPath id={'crop-' + name}>
        <rect x={crop[0]} y={crop[1]} width={crop[2]} height={crop[3]} />
      </clipPath>
    {/each}
  </defs>
</svg>
