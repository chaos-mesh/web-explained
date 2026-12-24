<script lang="ts">
  import { useText } from '#lib/i18n/context.js'
  import Braces from '@lucide/svelte/icons/braces'
  import type { Lab } from '#lib/lab/catalog.js'
  import type { Stage } from '#lib/lab/guide.js'
  import type { Field, Settings } from '#lib/lab/settings.js'
  import { abortsWorkflow } from '#lib/lab/timeline.js'
  import { toYaml } from '#lib/lab/manifest.js'
  import Clipboard from './Clipboard.svelte'

  let { lab, settings, changed, stage }: { lab: Lab; settings: Settings; changed?: Field; stage: Stage } = $props()
  const t = useText()
  const paths: Partial<Record<Field, string[]>> = {
    link: ['app'],
    bandwidth: ['rate'],
    service: ['app'],
    cluster: ['remoteCluster'],
    execution: ['templateType'],
    interval: ['schedule'],
    abort: ['abortWithStatusCheck'],
    threshold: ['failureThreshold'],
    cpu: ['load'],
    skew: ['timeOffset'],
    latency: ['latency', 'delay'],
    duration: ['duration', 'deadline'],
    replicas: [],
    timeout: [],
  }
  let yaml = $derived(toYaml(lab, settings))
  let keys = $derived.by(() => {
    if (changed) return paths[changed] ?? [changed]
    switch (stage) {
      case 'baseline':
      case 'recovery':
        return []
      case 'selection':
        return ['app', 'path', 'ec2Instance', 'vmName', 'instance', 'remoteCluster']
      case 'removal':
        if (lab.id === 'status-check' && abortsWorkflow(settings)) return ['abortWithStatusCheck', 'failureThreshold']
        return lab.fields.includes('duration') ? ['duration', 'deadline'] : ['action']
      case 'injection':
        if (lab.section === 'Schedules') return ['schedule']
        if (lab.id === 'network-netem') return ['latency', 'loss']
        if (lab.id === 'workflow') return ['templateType']
        if (lab.fields.includes('latency')) return ['latency', 'delay']
        return ['action', 'load', 'size', 'timeOffset', 'probability', 'abort']
    }
  })
  function highlight({ key, value }: (typeof lines)[number]) {
    if (!key || !keys.includes(key)) return false
    return key === 'templateType' ? value.trim() === settings.execution : !!value.trim()
  }
  let lines = $derived(
    yaml
      .trimEnd()
      .split('\n')
      .map((line) => {
        const match = /^(\s*(?:- )?)([\w-]+):(.*)$/.exec(line)
        return { prefix: match?.[1] ?? line, key: match?.[2], value: match?.[3] ?? '' }
      }),
  )
  // Initially keep the resource name and kind visible, even for long workflow manifests.
  let first = $derived(!changed && stage === 'injection' ? 0 : lines.findIndex(highlight))
  function reveal(row: HTMLElement) {
    const pane = row.parentElement
    if (!pane) return
    if (row.offsetTop < pane.scrollTop || row.offsetTop + row.offsetHeight > pane.scrollTop + pane.clientHeight) {
      const previous = row.previousElementSibling as HTMLElement | null
      pane.scrollTop = previous ? previous.offsetTop : 0
    }
  }
</script>

<section id="yaml" class="manifest" aria-label={t('YAML manifest', 'YAML 清单')}>
  <div class="panel-heading">
    <Braces size={17} />
    <h2>YAML</h2>
    <Clipboard text={() => yaml} />
  </div>
  <code class="source" aria-label="Chaos Mesh YAML">
    {#each lines as line, i (i)}
      <span
        class={['row', { highlight: highlight(line) }]}
        data-line={i + 1}
        {@attach first === i ? reveal : undefined}
      >
        <span class="statement">
          {line.prefix}{#if line.key}<span class="key">{line.key}:</span>{line.value}{/if}
        </span>
      </span>
    {/each}
  </code>
</section>

<style>
  .manifest {
    grid-area: manifest;
    scroll-margin-block-start: var(--header);
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    border-inline-start: 1px solid var(--edge);
    padding-bottom: var(--inset);
  }
  .source {
    display: block;
    position: relative;
    margin-inline: var(--inset);
    min-inline-size: 0;
    min-block-size: 0;
    padding-block: clamp(0.4rem, 5dvh - 1.85rem, 0.7rem);
    flex: 1;
    overflow: auto;
    border-radius: var(--radius);
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--text);
    font-size: 0.74rem;
    line-height: clamp(0.935rem, 2.04dvh, 1.25rem);
    scrollbar-width: thin;
  }
  .row {
    display: flex;
    padding-inline-end: 0.6rem;
  }
  .statement {
    min-width: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .row::before {
    content: attr(data-line);
    color: var(--quiet);
    user-select: none;
    flex: none;
    inline-size: 2.25rem;
    padding-inline-end: 0.7rem;
    font-size: 0.685rem;
    text-align: end;
  }
  .key {
    color: var(--accent-text);
  }
  .row.highlight {
    background: var(--tint);
    box-shadow: inset 2px 0 var(--accent);
  }
  .highlight,
  .highlight::before {
    color: var(--accent);
  }
  .highlight .statement {
    font-weight: 500;
  }
  .highlight .key {
    font-weight: 400;
  }
  @media (width<74rem) {
    .manifest {
      border-inline-start: 0;
      border-top: 1px solid var(--edge);
    }
    .source {
      flex: auto;
      max-height: 30rem;
      line-height: 1.55;
    }
  }
  @media (width<21rem) {
    .manifest {
      --inset: 0.75rem;
    }
  }
  @media (width<24rem) {
    .row::before {
      inline-size: 2rem;
      padding-inline-end: 0.5rem;
    }
  }
</style>
