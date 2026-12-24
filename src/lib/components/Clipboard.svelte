<script lang="ts">
  import { useText } from '#lib/i18n/context.js'
  import Check from '@lucide/svelte/icons/check'
  import Copy from '@lucide/svelte/icons/copy'
  import X from '@lucide/svelte/icons/x'
  import { onDestroy, tick } from 'svelte'

  let { text, onmanual }: { text: () => string; onmanual?: () => void } = $props()
  const t = useText()
  let copied = $state(false)
  const label = $derived(onmanual ? t('Copy link', '复制链接') : t('Copy YAML', '复制 YAML'))
  let manual = $state('')
  let dialog = $state<HTMLDialogElement>()
  let output = $state<HTMLTextAreaElement>()
  let reset: ReturnType<typeof setTimeout>
  onDestroy(() => clearTimeout(reset))

  async function copy() {
    const value = text()
    try {
      await navigator.clipboard.writeText(value)
      copied = true
      clearTimeout(reset)
      reset = setTimeout(() => (copied = false), 1800)
    } catch {
      if (onmanual) return onmanual()
      manual = value
      await tick()
      dialog?.showModal()
      output?.select()
    }
  }
</script>

<button
  class={onmanual ? 'primary btn' : 'action copy'}
  type="button"
  onclick={copy}
  title={copied ? t('Copied', '已复制') : label}
  aria-label={copied ? t('Copied', '已复制') : label}
>
  {#if copied}<Check size={15} />{:else}<Copy size={15} />{/if}
  <span aria-live="polite">{copied ? t('Copied', '已复制') : onmanual ? label : t('Copy', '复制')}</span>
</button>
{#if !onmanual}
  <dialog bind:this={dialog} aria-label={t('Manual copy', '手动复制')} closedby="any">
    <div class="mb-3 flex items-center justify-between gap-3">
      <label for="yaml-copy">{label}</label>
      <button class="icon-button" type="button" aria-label={t('Dismiss', '关闭')} onclick={() => dialog?.close()}>
        <X size={18} />
      </button>
    </div>
    <textarea readonly id="yaml-copy" bind:this={output} value={manual} rows="12"></textarea>
  </dialog>
{/if}

<style>
  button.primary {
    min-inline-size: 0;
    padding-inline: 0.5rem;
  }
  .copy {
    font-size: 0.82rem;
    margin-inline-start: auto;
    color: var(--muted);
  }
  textarea {
    width: 100%;
    font: 0.85rem/1.45 var(--mono);
    padding: 0.5rem;
    border-radius: 0.5rem;
    border: 1px solid var(--edge);
  }
</style>
