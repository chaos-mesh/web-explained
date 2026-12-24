<script lang="ts">
  import { useText } from '#lib/i18n/context.js'
  import { fieldsZh, optionsZh } from '#lib/i18n/controls.js'
  import ArrowLeft from '@lucide/svelte/icons/arrow-left'
  import ArrowLeftRight from '@lucide/svelte/icons/arrow-left-right'
  import ArrowRight from '@lucide/svelte/icons/arrow-right'
  import { fields, type Field, type ReplicaCounts, type Settings, type Value } from '#lib/lab/settings.js'

  let {
    keys,
    settings,
    replicaCounts,
    change,
  }: { keys: Field[]; settings: Settings; replicaCounts?: ReplicaCounts; change: (key: Field, value: Value) => void } =
    $props()
  const t = useText()
  const arrows: Record<string, typeof ArrowRight> = { to: ArrowRight, from: ArrowLeft, both: ArrowLeftRight }
  const replicaLabel = $derived(
    t(`${fields.service.items[settings.service]} replicas`, `${optionsZh[settings.service]}副本数`),
  )

  function optionLabel(key: Field, id: string, label: string) {
    const name = t(label, optionsZh[id] ?? label)
    const count = key === 'service' ? replicaCounts?.[id] : undefined
    if (count === undefined) return name
    return t(`${name} · ${count} ${count === 1 ? 'pod' : 'pods'}`, `${name} · ${count} 个副本`)
  }
</script>

<div class="fields">
  {#each keys as key (key)}
    {const field = $derived(fields[key])}
    {const value = $derived(settings[key])}
    {#if field.type === 'range'}
      {const unit = $derived(field.unit === 'checks' ? t(value === 1 ? 'check' : 'checks', '次') : field.unit)}
      <div class="field">
        <div class="label-row">
          <label for={'control-' + key}>{key === 'replicas' ? replicaLabel : t(field.label, fieldsZh[key])}</label>
          <output for={'control-' + key}>{value}{unit ? ' ' + unit : ''}</output>
        </div>
        <input
          id={'control-' + key}
          type="range"
          min={field.min}
          max={field.max}
          step={field.step}
          {value}
          aria-valuetext={unit ? value + ' ' + unit : String(value)}
          style:--progress={((Number(value) - field.min) / (field.max - field.min)) * 100 + '%'}
          oninput={(e) => change(key, e.currentTarget.valueAsNumber)}
        />
      </div>
    {:else if field.segmented}
      <fieldset class="field">
        <legend>{t(field.label, fieldsZh[key])}</legend>
        <div class="segment">
          {#each Object.entries(field.items) as [id, label] (id)}
            {const Icon = $derived(arrows[id])}
            <button type="button" class="tap-target" aria-pressed={value === id} onclick={() => change(key, id)}>
              {#if Icon}<Icon size={13} />{/if}{t(label, optionsZh[id] ?? label)}
            </button>
          {/each}
        </div>
      </fieldset>
    {:else}
      <div class="field">
        <label for={'control-' + key}>{t(field.label, fieldsZh[key])}</label>
        <select class="select" id={'control-' + key} {value} onchange={(e) => change(key, e.currentTarget.value)}>
          {#each Object.entries(field.items) as [id, label] (id)}
            <option value={id}>{optionLabel(key, id, label)}</option>
          {/each}
        </select>
      </div>
    {/if}
  {/each}
</div>

<style>
  .fields {
    display: grid;
    gap: clamp(0.7rem, 2.1dvh, 1.25rem);
    margin-top: 1rem;
  }
  .field {
    min-inline-size: 0;
    font-size: 0.844rem;
    color: var(--text);
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  .label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.25rem;
    flex-wrap: wrap;
  }
  output {
    font: 500 0.8125rem/1.5 var(--mono);
    color: var(--accent-text);
    white-space: nowrap;
  }
  legend {
    margin-block-end: 0.45rem;
  }
  .segment {
    display: flex;
    align-items: stretch;
    padding: 1px;
    background: var(--soft);
    border: 1px solid var(--line);
    border-radius: var(--radius);
  }
  .segment button {
    min-inline-size: 0;
    min-block-size: var(--control-size);
    flex: 1;
    display: flex;
    justify-content: center;
    align-items: center;
    border: 1px solid transparent;
    gap: 0.25rem;
    border-radius: calc(var(--radius) - 2px);
    padding: 0.25rem 0;
    font-size: 0.8125rem;
    color: var(--muted);
  }
  .segment button[aria-pressed='true'] {
    background: var(--paper);
    border-color: var(--edge);
    color: var(--accent);
    font-weight: 500;
  }
  .segment button:hover {
    color: var(--accent);
  }
  input[type='range'] {
    appearance: none;
    width: 100%;
    height: 1.5rem;
    border: 0;
    padding: 0;
    margin: 0;
    background: linear-gradient(to right, var(--primary) var(--progress), var(--line) var(--progress)) left center /
      100% 4px no-repeat;
  }
  input[type='range']::-webkit-slider-thumb {
    appearance: none;
    inline-size: 14px;
    block-size: 14px;
    border: 2px solid var(--accent);
    border-radius: 100%;
    background: var(--paper);
  }
  input[type='range']::-moz-range-thumb {
    box-sizing: border-box;
    inline-size: 14px;
    block-size: 14px;
    border: 2px solid var(--accent);
    border-radius: 100%;
    background: var(--paper);
  }
  input[type='range']:hover::-webkit-slider-thumb {
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--primary) 14%, transparent);
  }
  @media (width>=48rem) and (height<=50rem) {
    .fields {
      gap: 0.75rem;
      margin-top: 0.65rem;
    }
  }
  @media (pointer: coarse) {
    input[type='range'] {
      height: 2rem;
    }
  }
  @media (width<48rem) {
    .segment button {
      min-block-size: 2.25rem;
    }
    .fields {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(13rem, 100%), 1fr));
      gap: 0.55rem 1.5rem;
      margin-block-start: 0.65rem;
    }
    .field:has(input) {
      gap: 0;
    }
  }
  @media (width<29rem) {
    .fields {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.55rem 1.25rem;
    }
    .field:not(:has(input)),
    .field:only-child,
    .field:has(input):nth-child(odd):last-child,
    .field:has(+ fieldset):first-child,
    fieldset + .field:last-child {
      grid-column: 1/-1;
    }
    .field,
    output {
      font-size: 0.8rem;
    }
  }
</style>
