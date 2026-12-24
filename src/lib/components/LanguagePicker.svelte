<script lang="ts">
  import Languages from '@lucide/svelte/icons/languages'
  import ChevronDown from '@lucide/svelte/icons/chevron-down'
  import { useText } from '#lib/i18n/context.js'
  import type { Language } from '#lib/i18n/text.js'

  let { value, onchange }: { value: Language; onchange: (next: Language) => void } = $props()
  const t = useText()
</script>

<label title={t('Language', '语言')}>
  <span class="sr-only">{t('Language', '语言')}</span>
  <Languages size={17} aria-hidden="true" />
  <select class="language action" name="language" bind:value={() => value, onchange}>
    <option value="en" lang="en">English</option>
    <option value="zh-CN" lang="zh-CN">简体中文</option>
  </select>
  <ChevronDown size={14} aria-hidden="true" />
</label>

<style>
  label {
    position: relative;
    display: inline-flex;
    align-items: center;
    flex: none;
    color: var(--text);
  }
  label :global(svg) {
    position: absolute;
    pointer-events: none;
  }
  label :global(svg:first-of-type) {
    inset-inline-start: 0.5rem;
  }
  label :global(svg:last-of-type) {
    inset-inline-end: 0.5rem;
    color: var(--muted);
    transition: transform 0.16s ease;
  }
  select {
    appearance: none;
    inline-size: 7.375rem;
    padding-inline: 1.875rem 1.625rem;
    cursor: pointer;
    text-align: center;
    font-weight: 500;
    border: 0;
  }
  select:open {
    background: var(--soft);
  }
  select:open + :global(svg) {
    transform: rotate(180deg);
  }
  option {
    color: var(--text);
    font: 400 0.875rem/1.4 var(--font-sans);
    text-align: start;
  }

  /* Keep the native select for keyboard navigation and platform pickers. */
  @supports (appearance: base-select) {
    select,
    select::picker(select) {
      appearance: base-select;
    }
    select::picker-icon {
      display: none;
    }
    select::picker(select) {
      margin-block: 0.4rem;
      min-inline-size: 9rem;
      padding: 0.3rem;
      color: var(--text);
      background: var(--paper);
      border: 1px solid var(--edge);
      border-radius: 0.625rem;
      box-shadow:
        0 8px 24px #0b243f1a,
        0 2px 6px #0b243f0d;
    }
    option {
      padding: 0.5rem 0.65rem;
      border-radius: var(--radius);
      gap: 0.75rem;
    }
    option:checked {
      font-weight: 500;
      background: var(--tint);
      color: var(--accent);
    }
    option::checkmark {
      order: 1;
      margin-inline-start: auto;
    }
    option:hover,
    option:focus-visible {
      background: var(--soft);
    }
    @media (pointer: coarse) {
      option {
        min-block-size: 2.75rem;
      }
    }
  }
  @media (width<73rem) {
    select {
      inline-size: 5.75rem;
      padding-inline-start: 0.5rem;
    }
    label :global(svg:first-of-type) {
      display: none;
    }
  }
  @media (width<38rem), (48rem<=width<59rem) {
    select {
      inline-size: 2.75rem;
      padding-inline: 0;
      color: transparent;
      overflow: hidden;
    }
    label :global(svg:first-of-type) {
      display: block;
      inset-inline-start: 0.375rem;
    }
    label :global(svg:last-of-type) {
      inset-inline-end: 0.25rem;
    }
  }
</style>
