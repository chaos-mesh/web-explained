<script lang="ts">
  import './layout.css'
  import { page } from '$app/state'
  import Compass from '@lucide/svelte/icons/compass'
  import FlaskConical from '@lucide/svelte/icons/flask-conical'
  import CalendarClock from '@lucide/svelte/icons/calendar-clock'
  import Workflow from '@lucide/svelte/icons/workflow'
  import BookOpen from '@lucide/svelte/icons/book-open'
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right'
  import Moon from '@lucide/svelte/icons/moon'
  import Sun from '@lucide/svelte/icons/sun'
  import LanguagePicker from '#lib/components/LanguagePicker.svelte'
  import { onMount, setContext } from 'svelte'
  import { languageKey } from '#lib/i18n/context.js'
  import { sectionsZh, type Translate, type Language } from '#lib/i18n/text.js'
  import { routeFor } from '#lib'
  import { sections, sectionStart } from '#lib/lab/catalog.js'
  import mark from '#lib/assets/favicon.svg'
  import darkMark from '#lib/assets/mark-dark.svg'
  import { pageInfo, siteName } from '#lib/sharing.js'
  import Share from '#lib/components/Share.svelte'
  import GlyphDefs from '#lib/components/GlyphDefs.svelte'
  import type { LayoutProps } from './$types'

  let { children }: LayoutProps = $props()
  let lab = $derived(page.data.lab)
  let dark = $state(false)
  let language = $state<Language>('en')
  const t: Translate = (en, zh) => (language === 'zh-CN' ? zh : en)
  setContext(languageKey, t)
  const info = $derived(pageInfo(lab, t))
  const canonical = $derived(__SITE_ORIGIN__ + info.path)
  const image = $derived(__SITE_ORIGIN__ + info.image)
  $effect(() => {
    document.documentElement.lang = language
  })
  const icons = { Experiments: FlaskConical, Schedules: CalendarClock, Workflows: Workflow }
  let docs = $derived('https://chaos-mesh.org/' + t('docs/', 'zh/docs/') + (lab ? lab.category.doc + '/' : ''))

  onMount(() => {
    dark = document.documentElement.dataset.theme === 'dark'
    try {
      if (localStorage.getItem('explained-language') === 'zh-CN') language = 'zh-CN'
    } catch {
      // Storage is optional.
    }
  })

  function switchLanguage(next: Language) {
    language = next
    try {
      localStorage.setItem('explained-language', language)
    } catch {
      // Keep the selection for this visit.
    }
  }

  function switchTheme() {
    dark = !dark
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    try {
      localStorage.setItem('explained-theme', document.documentElement.dataset.theme)
    } catch {
      /* Keep switching themes functional without persistent storage. */
    }
  }
</script>

<svelte:head>
  <link rel="icon" href={mark} />
  <title>{info.title}</title>
  <meta name="description" content={info.description} />
  <link rel="canonical" href={canonical} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content={siteName} />
  <meta property="og:title" content={info.title} />
  <meta property="og:description" content={info.description} />
  <meta property="og:url" content={canonical} />
  <meta property="og:image" content={image} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:alt" content={info.title} />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={info.title} />
  <meta name="twitter:description" content={info.description} />
  <meta name="twitter:image" content={image} />
  <meta name="twitter:image:alt" content={info.title} />
</svelte:head>

<a class="skip" href="#content">{t('Skip to content', '跳到正文')}</a>
<GlyphDefs />
<div class="shell">
  <header class="masthead">
    <a class="brand" href={routeFor()}>
      <img class="day" src={mark} alt="" width="27" height="28" />
      <img class="night" src={darkMark} alt="" width="27" height="28" />
      <span lang="en">Chaos Mesh <span>Explained</span></span>
    </a>
    <div class="tools">
      <nav aria-label={t('Playground sections', '演示导航')}>
        <a href={routeFor()} aria-current={lab ? undefined : 'page'}>
          <Compass size={16} />{t('Overview', '概览')}
        </a>
        {#each sections as section (section.title)}
          {const Icon = $derived(icons[section.title])}
          <a
            aria-current={lab?.section === section.title ? 'location' : undefined}
            href={routeFor(sectionStart(section))}
          >
            <Icon size={16} />{t(section.title, sectionsZh[section.title])}
          </a>
        {/each}
      </nav>
      <div class="actions">
        <a
          href={docs}
          target="_blank"
          rel="external noreferrer"
          class="action docs"
          aria-label={t('Docs', '文档')}
          title={t('Documentation', '文档')}
        >
          <span>{t('Docs', '文档')} <ArrowUpRight size={14} /></span><BookOpen size={18} />
        </a>
        <LanguagePicker value={language} onchange={switchLanguage} />
        <Share {lab} {info} logo={dark ? darkMark : mark} />
        <button
          class="icon-button theme"
          type="button"
          aria-label={dark ? t('Use light theme', '切换为浅色主题') : t('Use dark theme', '切换为深色主题')}
          onclick={switchTheme}
        >
          {#if dark}<Sun size={18} />{:else}<Moon size={18} />{/if}
        </button>
      </div>
    </div>
  </header>

  {@render children()}
</div>

<style>
  .skip {
    position: fixed;
    z-index: 10;
    inset-block-start: 0;
    padding: 1rem;
    transform: translateY(-120%);
    background: var(--paper);
  }
  .skip:focus-visible {
    transform: none;
  }

  /* Header and workspace share the same tracks, including at the tablet breakpoint. */
  .shell {
    --rail: clamp(16.75rem, 18.7vw, 21rem);
    --tracks: var(--rail) minmax(0, 1fr) clamp(21rem, 23.85vw, 26rem);
    display: grid;
    grid-template-columns: var(--tracks);
    grid-template-rows: var(--header) 1fr;
    min-block-size: 100dvh;
  }
  .masthead {
    grid-column: 1/-1;
    display: grid;
    grid-template-columns: var(--tracks);
    grid-template-columns: subgrid;
    min-inline-size: 0;
    background: var(--paper);
    position: sticky;
    inset-block-start: 0;
    z-index: 5;
    align-items: stretch;
    border-block-end: 1px solid var(--edge);
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    padding-inline: var(--gutter);
    font-size: 1.11rem;
    font-weight: 500;
    letter-spacing: -0.028em;
    line-height: 1.15;
    white-space: nowrap;
    position: relative;
  }
  .brand::after {
    content: '';
    border-inline-end: 1px solid var(--edge);
    position: absolute;
    inset-block: 30%;
    inset-inline-end: 0;
  }
  .brand span span {
    font-weight: 400;
    letter-spacing: -0.026em;
    color: var(--muted);
  }
  .night,
  :global([data-theme='dark']) .day {
    display: none;
  }
  :global([data-theme='dark']) .night {
    display: block;
  }
  .docs span {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
  }
  .docs > :global(svg) {
    display: none;
  }
  .tools,
  .actions,
  nav,
  nav a {
    display: flex;
    align-items: center;
  }
  .tools {
    grid-column: 2/-1;
    padding-inline: var(--gutter) var(--inset);
    gap: 1rem;
  }
  .actions {
    margin-inline-start: auto;
    gap: clamp(0.45rem, 1.25vw, 1.2rem);
  }
  nav {
    align-self: stretch;
    gap: clamp(1rem, 2vw, 2.25rem);
  }
  nav a {
    gap: 0.48rem;
    position: relative;
    height: 100%;
    color: var(--muted);
    font-size: 0.86rem;
    font-weight: 500;
    outline-offset: -2px;
  }
  nav a:hover,
  nav [aria-current] {
    color: var(--accent);
  }
  nav [aria-current]::after {
    content: '';
    position: absolute;
    inset-inline: 0;
    inset-block-end: -1px;
    height: 2px;
    background: currentColor;
  }
  @media (67rem<=width<73rem) {
    .tools,
    .actions {
      gap: 0.5rem;
    }
  }
  @media (48rem<=width<74rem) {
    .shell {
      --tracks: var(--rail) calc(50% - var(--rail)) minmax(0, 1fr);
    }
    .tools {
      padding-inline-end: var(--gutter);
    }
  }
  @media (48rem<=width<67rem), (width<32rem) {
    nav :global(svg) {
      display: none;
    }
    nav a {
      font-size: 0.81rem;
    }
  }
  @media (48rem<=width<67rem) {
    .tools {
      gap: 0.65rem;
      padding-inline-start: 1rem;
    }
    nav {
      gap: clamp(0.7rem, 1.65vw, 1rem);
    }
    .actions {
      gap: 0.25rem;
    }
  }
  @media (48rem<=width<50rem) {
    .shell {
      --rail: 15.75rem;
    }
    nav {
      gap: 0.7rem;
    }
  }
  @media (width<48rem) {
    .shell {
      --tracks: minmax(0, 1fr);
    }
    .masthead {
      grid-template-columns: 1fr auto;
      grid-template-rows: var(--bar) 1fr;
    }
    .brand {
      font-size: 1.035rem;
      padding-inline-end: 0.25rem;
      gap: 0.45rem;
    }
    .brand::after {
      display: none;
    }
    .brand img {
      width: 1.52rem;
    }
    .tools {
      display: contents;
    }
    .actions {
      grid-area: 1/2;
      gap: 0.25rem;
      padding-inline-end: var(--gutter);
    }
    nav {
      grid-column: 1 / -1;
      grid-row: 2;
      justify-content: space-evenly;
      gap: 0;
      border-top: 1px solid var(--line);
    }
    nav a {
      justify-content: center;
      flex: 1;
    }
  }
  @media (width<28rem), (48rem<=width<59rem) {
    .docs span {
      display: none;
    }
    .docs {
      padding: 0;
      width: var(--control-size);
    }
    .docs > :global(svg) {
      display: block;
    }
    .actions {
      gap: 0;
    }
  }
  @media (width<26rem) {
    nav a {
      flex: 0 1 auto;
      font-size: 0.75rem;
    }
    .brand {
      font-size: 0.93rem;
      padding-inline-start: 0.625rem;
      gap: 0.375rem;
    }
    .brand img {
      width: 1.25rem;
    }
  }
  @media (width<24rem) {
    .brand > span > span {
      display: block;
    }
  }
  @media (width<48rem) and (height<41rem) {
    .masthead {
      position: static;
    }
    .shell > :global(main) {
      --header: 0px;
    }
  }
</style>
