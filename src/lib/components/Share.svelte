<script lang="ts">
  import { tick } from 'svelte'
  import { afterNavigate } from '$app/navigation'
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right'
  import Link from '@lucide/svelte/icons/link'
  import X from '@lucide/svelte/icons/x'
  import { useText } from '#lib/i18n/context.js'
  import { type pageInfo, shareLink, xIntent } from '#lib/sharing.js'
  import type { Lab } from '#lib/lab/catalog.js'
  import Clipboard from './Clipboard.svelte'

  let { lab, info, logo }: { lab?: Lab; info: ReturnType<typeof pageInfo>; logo: string } = $props()
  const id = $props.id()
  const t = useText()
  const heading = $derived(lab ? t('Share experiment', '分享实验') : t('Share playground', '分享演示'))
  let dialog: HTMLDialogElement
  let address = $state<HTMLTextAreaElement>()
  let link = $state('')
  let manual = $state(false)

  afterNavigate(() => dialog.close())

  async function open() {
    link = shareLink(new URL(location.href), lab)
    manual = false
    await tick()
    dialog.showModal()
  }

  function selectLink() {
    manual = true
    address?.focus()
    address?.select()
  }
</script>

<button type="button" class="share btn" aria-haspopup="dialog" aria-label={heading} title={heading} onclick={open}>
  <Link size={15} />
  <span>{t('Share', '分享')}</span>
</button>
<dialog bind:this={dialog} aria-labelledby={id} closedby="any" onclose={() => (link = '')}>
  <div class="dialog-heading">
    <h2 {id}>{heading}</h2>
    <button type="button" class="icon-button" aria-label={t('Close', '关闭')} onclick={() => dialog.close()}>
      <X size={18} />
    </button>
  </div>
  {#if link}
    <div class="preview">
      <img src={logo} alt="" width="32" height="32" />
      <div>
        <h3>{info.title}</h3>
        <p>{info.description}</p>
      </div>
    </div>
    <textarea
      readonly
      rows="3"
      spellcheck="false"
      aria-label={t('Link to share', '分享链接')}
      bind:this={address}
      value={link}
      onfocus={(event) => event.currentTarget.select()}></textarea>
    {#if manual}
      <p role="status">
        {t('Link selected. Copy it with your browser’s Copy command.', '已选中链接，请使用浏览器的复制功能。')}
      </p>
    {/if}
    <div class="share-actions">
      <Clipboard text={() => link} onmanual={selectLink} />
      <a
        class="post"
        href={xIntent(link, info.title + '\n' + info.description)}
        target="_blank"
        rel="noopener noreferrer external"
      >
        <span aria-hidden="true">&#x1D54F;</span>
        {t('Share on X', '分享到 X')}
        <ArrowUpRight size={16} />
      </a>
    </div>
  {/if}
</dialog>

<style>
  .share {
    min-inline-size: 6rem;
  }
  dialog {
    width: min(29rem, calc(100% - 2rem));
    padding: clamp(1rem, 4vw, 1.375rem);
    overflow-wrap: anywhere;
  }
  .dialog-heading,
  .post,
  .preview {
    display: flex;
    align-items: center;
    gap: 0.625rem;
  }
  .dialog-heading {
    justify-content: space-between;
    margin-block-end: 0.75rem;
  }
  h2 {
    font-size: 1.0625rem;
    font-weight: 600;
  }
  .preview {
    align-items: flex-start;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 1rem;
    gap: 0.875rem;
  }
  img {
    flex: none;
  }
  h3 {
    font-weight: 600;
    font-size: 0.90625rem;
    line-height: 1.45;
    text-wrap: pretty;
  }
  p {
    margin-block-start: 0.375rem;
    color: var(--muted);
    font-size: 0.8125rem;
    line-height: 1.55;
  }
  .share-actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin-block-start: 1rem;
    gap: 0.75rem;
  }
  textarea {
    display: block;
    field-sizing: content;
    width: 100%;
    min-block-size: 2.5rem;
    max-block-size: 10rem;
    resize: none;
    margin-block-start: 1rem;
    border: 1px solid var(--edge);
    border-radius: var(--radius);
    padding: 0.5rem 0.625rem;
    font: 0.8125rem/1.45 var(--mono);
    word-break: break-all;
    color: var(--text);
    background: var(--paper);
  }
  .post {
    min-height: max(2.5rem, var(--control-size));
    justify-content: center;
    border-radius: var(--radius);
    background: var(--ink);
    color: var(--paper);
    font-weight: 500;
    line-height: 1.4;
  }
  .post span {
    font-size: 1.125rem;
    line-height: 1;
  }
  .post:hover {
    background: var(--text);
  }
  @media (width < 23rem) {
    .post :global(svg) {
      display: none;
    }
    .preview {
      padding: 0.75rem;
      gap: 0.625rem;
    }
    .preview img {
      width: 1.5rem;
      height: 1.5rem;
    }
  }
  @media (height < 28rem) and (orientation: landscape) {
    dialog {
      width: min(40rem, calc(100% - 2rem));
      max-height: calc(100dvh - 1rem);
      padding: 0.625rem 1rem;
    }
    .dialog-heading {
      margin-block-end: 0.375rem;
    }
    .preview {
      padding: 0.5rem 0.875rem;
    }
    textarea,
    .share-actions {
      margin-block-start: 0.5rem;
    }
  }
  @media (pointer: coarse) {
    textarea {
      font-size: 1rem;
    }
  }
  @media (width<38rem), (48rem<=width<59rem) {
    .share :global(svg) {
      width: 1.125rem;
      height: 1.125rem;
    }
    button.share {
      padding: 0;
      min-inline-size: var(--control-size);
      border: 0;
    }
    .share span {
      position: absolute;
      clip-path: inset(50%);
      width: 1px;
      height: 1px;
      overflow: hidden;
      white-space: normal;
      overflow-wrap: anywhere;
    }
  }
</style>
