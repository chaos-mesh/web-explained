<script lang="ts">
  import { useText } from '#lib/i18n/context.js'
  import { lessonsZh } from '#lib/i18n/lessons.js'
  import { groupNamesZh } from '#lib/i18n/controls.js'
  import { sectionsZh } from '#lib/i18n/text.js'
  import Check from '@lucide/svelte/icons/check'
  import ChevronDown from '@lucide/svelte/icons/chevron-down'
  import Search from '@lucide/svelte/icons/search'
  import X from '@lucide/svelte/icons/x'
  import { onDestroy } from 'svelte'
  import { sections, type Experiment, type Lab } from '#lib/lab/catalog.js'
  import type { Group } from '#lib/lab/lesson.js'
  import { routeFor } from '#lib'

  let { lab }: { lab: Lab } = $props()
  const t = useText()
  const id = $props.id()
  let trigger: HTMLButtonElement
  let panel: HTMLElement
  let query = $state('')
  let expanded = $state(false)
  let hoverPending = false
  let preview = false
  let timer: ReturnType<typeof setTimeout>
  const title = $derived(t(lab.title, lessonsZh[lab.id].title))
  let wide = $derived(lab.section === 'Experiments')
  let groups: readonly Group[] = $derived(sections.find((s) => s.title === lab.section)!.groups)
  let search = $derived(query.trim().toLowerCase())
  let matches = $derived(
    groups
      .map((group) => ({
        title: group.title,
        items: group.categories.flatMap((category) =>
          category.lessons.filter((lesson) => {
            if (!search) return true
            const zh = lessonsZh[lesson.id as Experiment]
            return [
              group.title,
              groupNamesZh[group.title],
              category.name,
              category.kind,
              lesson.id,
              lesson.title,
              lesson.description,
              zh.title,
              zh.description,
            ].some((value) => value?.toLowerCase().includes(search))
          }),
        ),
      }))
      .filter((group) => group.items.length),
  )

  function place() {
    if (!expanded) return
    const rect = trigger.getBoundingClientRect()
    if (rect.bottom <= 0 || rect.top >= window.innerHeight) {
      panel.hidePopover()
      return
    }
    panel.style.left = Math.max(8, rect.left - 8) + 'px'
    panel.style.top = rect.bottom + 'px'
    panel.style.maxHeight = Math.max(0, window.innerHeight - rect.bottom - 12) + 'px'
  }

  function toggling(e: ToggleEvent) {
    expanded = e.newState === 'open'
    if (expanded) {
      place()
      panel.scrollTop = 0
    } else {
      preview = false
      query = ''
    }
  }

  function enter(event: PointerEvent) {
    clearTimeout(timer)
    hoverPending = !expanded && event.pointerType !== 'touch' && matchMedia('(any-hover: hover)').matches
  }

  // A new lesson can mount under a stationary pointer. Only the first real
  // movement after entering opens a preview, so Escape also stays effective.
  function previewOnMove() {
    if (!hoverPending) return
    hoverPending = false
    preview = true
    panel.showPopover()
  }

  function leave() {
    if (!preview) return
    // Keep diagonal movement from the title to the far column inside the same gesture.
    timer = setTimeout(() => {
      if (preview && !panel.matches(':hover, :focus-within')) panel.hidePopover()
    }, 220)
  }
  onDestroy(() => clearTimeout(timer))

  function activate(event: MouseEvent) {
    // The first click after a hover pins the preview instead of closing it.
    if (preview) {
      event.preventDefault()
      preview = false
    }
  }

  function navigate(event: KeyboardEvent) {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
      event.preventDefault()
      panel.querySelector('a')?.click()
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    preview = false
    if (!expanded) panel.showPopover()
    const links = [...panel.querySelectorAll('a')]
    const index = links.findIndex((link) => link === event.target)
    const next = event.key === 'ArrowDown' ? index + 1 : index < 0 ? links.length - 1 : index - 1
    ;(links[next] ?? panel.querySelector('input') ?? trigger).focus()
  }

  function exit(e: FocusEvent) {
    if (e.relatedTarget instanceof Node && !panel.contains(e.relatedTarget) && e.relatedTarget !== trigger)
      panel.hidePopover()
  }
</script>

<svelte:window onresize={place} onscroll={place} />

<h1>
  <button
    type="button"
    bind:this={trigger}
    popovertarget={id}
    aria-controls={id}
    aria-expanded={expanded}
    aria-label={t(
      'Choose ' + (wide ? 'experiment' : lab.section === 'Schedules' ? 'schedule' : 'workflow') + ', ' + title,
      '选择' + sectionsZh[lab.section] + '，当前为' + title,
    )}
    onpointerenter={enter}
    onpointermove={previewOnMove}
    onpointerleave={leave}
    onclick={activate}
    onkeydown={navigate}
    onfocusout={exit}
  >
    <span>{title}</span>
    <span class="icon-button"><ChevronDown size={19} /></span>
  </button>
</h1>
<nav
  bind:this={panel}
  {id}
  popover="auto"
  aria-label={t(lab.section, sectionsZh[lab.section])}
  class={{ wide }}
  onbeforetoggle={toggling}
  onpointerenter={() => clearTimeout(timer)}
  onpointerleave={leave}
  onfocusout={exit}
>
  {#if wide}
    <div class="search">
      <Search size={16} />
      <input
        placeholder={t('Find an experiment', '搜索实验')}
        aria-label={t('Find an experiment', '搜索实验')}
        type="search"
        bind:value={query}
        onkeydown={navigate}
      />
      <button
        type="button"
        class="icon-button"
        aria-label={t('Close experiments', '关闭实验列表')}
        onclick={() => panel.hidePopover()}
      >
        <X size={16} />
      </button>
    </div>
  {/if}
  <div class="choices">
    {#each matches as group (group.title)}
      <section>
        <h2>{t(group.title, groupNamesZh[group.title])}</h2>
        {#each group.items as item (item.id)}
          <a
            href={routeFor(item.id)}
            onkeydown={navigate}
            aria-current={item.id === lab.id ? 'page' : undefined}
            onclick={() => panel.hidePopover()}
          >
            {t(item.title, lessonsZh[item.id as Experiment].title)}
            {#if item.id === lab.id}<Check size={15} />{/if}
          </a>
        {/each}
      </section>
    {:else}
      <p role="status">{t('No matching experiments.', '没有匹配的实验。')}</p>
    {/each}
  </div>
</nav>

<style>
  h1 {
    grid-column: 1 / -1;
    line-height: 1.22;
    font-weight: 500;
    font-size: clamp(1.42rem, 1.66vw, 1.72rem);
    margin-block: 0.5rem 0;
  }
  h1 button span:first-child {
    text-wrap: balance;
    padding-block: 0.35rem;
  }
  h1 button {
    display: grid;
    grid-template-columns: minmax(0, 1fr) var(--control-size);
    align-items: center;
    gap: 0.5rem;
    width: 100%;
    min-height: 2.75rem;
    border-radius: var(--radius);
    text-align: start;
    letter-spacing: -0.033em;
  }
  h1 button:is(:hover, [aria-expanded='true']) .icon-button {
    background: var(--soft);
  }
  h1 :global(svg) {
    color: var(--muted);
    transition: transform 0.14s;
  }
  h1 button[aria-expanded='true'] :global(svg) {
    transform: rotate(180deg);
    color: var(--accent);
  }
  nav {
    inset: auto;
    margin: 0;
    position: fixed;
    background: var(--paper);
    color: var(--ink);
    border: 1px solid var(--edge);
    border-radius: 0.65rem;
    box-shadow:
      0 10px 36px #0b243f1a,
      0 2px 7px #0b243f0d;
    inline-size: min(17rem, 100vw - 2 * var(--gutter) + 1rem);
    overflow: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scroll-padding-block: 3.4rem 0.75rem;
  }
  nav.wide {
    inline-size: min(45rem, 100vw - 2 * var(--gutter) + 1rem);
  }
  .search,
  a {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    color: var(--text);
  }
  .search {
    position: sticky;
    top: 0;
    padding: 0.5rem 0.75rem 0.5rem 1rem;
    background: var(--paper);
    border-bottom: 1px solid var(--line);
    color: var(--quiet);
    z-index: 1;
  }
  input {
    flex: 1;
    min-width: 0;
    padding-block: 0.4rem;
    font-size: 0.87rem;
  }
  input::placeholder {
    color: var(--quiet);
  }
  .choices {
    padding: 0.75rem;
  }
  .wide .choices {
    columns: 3 12rem;
    column-gap: 0.875rem;
  }
  section {
    break-inside: avoid;
    padding-bottom: 0.68rem;
  }
  section:last-child {
    padding-bottom: 0;
  }
  h2 {
    padding: 0.35rem 0.5rem;
    color: var(--quiet);
    font-size: 0.74rem;
    font-weight: 600;
  }
  a {
    font-size: 0.84rem;
    padding: 0.25rem 0.5rem;
    min-height: var(--control-size);
    justify-content: space-between;
    border-radius: 0.33rem;
  }
  a[aria-current] {
    color: var(--accent);
    background: var(--tint);
    font-weight: 500;
  }
  a:hover,
  a:focus-visible {
    background: var(--soft);
    color: var(--accent);
  }
  @media (width<48rem) {
    h1 {
      margin-block-start: 0;
      font-size: 1.25rem;
    }
    .wide .choices {
      columns: 2 10.5rem;
      column-gap: 0.5rem;
      padding: 0.5rem;
    }
  }
  @media (pointer: coarse) {
    input {
      font-size: 1rem;
    }
  }
</style>
