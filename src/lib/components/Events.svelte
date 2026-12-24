<script lang="ts">
  import { useText } from '#lib/i18n/context.js'
  import { momentsZh } from '#lib/i18n/moments.js'
  import ListTree from '@lucide/svelte/icons/list-tree'
  import { stamp, type Entry } from '#lib/lab/guide.js'

  const t = useText()
  let { log, seek }: { log: Entry[]; seek: (time: number) => void } = $props()

  function latest(row: HTMLLIElement) {
    const list = row.parentElement
    if (list) list.scrollTop = list.scrollHeight
  }
</script>

<section id="events" class="events" aria-label={t('Experiment events', '实验事件')}>
  <div class="panel-heading">
    <ListTree size={17} />
    <h2>{t('Events', '事件')}</h2>
    <span class="count">{log.length}</span>
  </div>
  <ol aria-live="polite">
    {#each log as item, i (item.time)}
      <li {@attach i === log.length - 1 ? latest : undefined}>
        <button type="button" onclick={() => seek(item.time)} title={t('Go to ', '跳至 ') + stamp(item.time)}>
          <time datetime={'PT' + item.time + 'S'}>{stamp(item.time)}</time>
          <span class={['dot', item.tone]}></span>
          <span class="record">
            <strong>{t(item.title, momentsZh[item.title])}</strong>
            <span class={item.tone}>{item.detail}</span>
          </span>
        </button>
      </li>
    {/each}
  </ol>
</section>

<style>
  .events {
    grid-area: events;
    scroll-margin-block-start: var(--header);
    display: flex;
    flex-direction: column;
    min-inline-size: 0;
    min-block-size: 0;
    border-inline-start: 1px solid var(--edge);
    border-top: 1px solid var(--edge);
  }
  .panel-heading {
    color: var(--muted);
    font-size: 0.78rem;
  }
  h2 {
    color: var(--ink);
  }
  .count {
    background: var(--soft);
    padding: 0.12rem 0.45rem;
    border-radius: 0.28rem;
    font: 400 0.75rem/1.4 var(--mono);
  }
  ol {
    padding-inline: var(--inset);
    overflow: auto;
    scrollbar-width: thin;
    padding-bottom: 0.45rem;
  }
  li + li {
    border-top: 1px solid var(--line);
  }
  button {
    display: grid;
    align-items: baseline;
    grid-template-columns: 2.65rem 7px minmax(0, 1fr);
    text-align: start;
    gap: 0.65rem;
    width: 100%;
    padding: clamp(0.24rem, 3dvh - 1.1rem, 0.43rem) 0.22rem;
    line-height: 1.45;
    font-size: 0.78rem;
    color: var(--muted);
  }
  li:first-child button {
    padding-block-start: 0.18rem;
  }
  button:focus-visible {
    outline-offset: -2px;
  }
  button:hover {
    background: var(--surface);
  }
  time {
    font-size: 0.76rem;
  }
  .record {
    display: grid;
    gap: 0.06rem;
    overflow-wrap: anywhere;
  }
  strong {
    font-size: 0.82rem;
    font-weight: 600;
    color: var(--ink);
  }
  .dot {
    display: block;
    width: 7px;
    height: 7px;
    align-self: start;
    margin-top: 0.4rem;
    background: var(--muted);
    border-radius: 50%;
  }
  .dot.active {
    background: var(--accent);
  }
  .dot.warning {
    background: var(--warning);
  }
  .record .warning {
    color: var(--warning);
  }
  .dot.good {
    background: var(--green);
  }
  .dot.problem {
    background: var(--danger);
  }
  .record .good {
    color: var(--green);
  }
  .record .problem {
    color: var(--danger);
  }
  @media (width<74rem) {
    ol {
      max-height: 30rem;
    }
  }
  @media (width<48rem) {
    .events {
      border-inline-start: 0;
    }
  }
</style>
