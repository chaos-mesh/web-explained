<script lang="ts">
  import { useText } from '#lib/i18n/context.js'
  import Pause from '@lucide/svelte/icons/pause'
  import Play from '@lucide/svelte/icons/play'
  import StepForward from '@lucide/svelte/icons/step-forward'
  import StepBack from '@lucide/svelte/icons/step-back'
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw'
  import ChevronDown from '@lucide/svelte/icons/chevron-down'
  import { stamp } from '#lib/lab/guide.js'
  const t = useText()
  let {
    time,
    total,
    speed = $bindable(),
    playing,
    seek,
    toggle,
  }: {
    time: number
    total: number
    speed: number
    playing: boolean
    seek: (time: number) => void
    toggle: () => void
  } = $props()
</script>

<div class="bar">
  <div class="buttons">
    <button
      type="button"
      class="icon-button"
      disabled={!time}
      aria-label={t('Rewind', '回到起点')}
      title={t('Rewind', '回到起点')}
      onclick={() => seek(0)}
    >
      <RotateCcw size={16} />
    </button>
    <button
      type="button"
      class="icon-button"
      disabled={!time}
      aria-label={t('Previous second', '后退一秒')}
      title={t('Previous second', '后退一秒')}
      onclick={() => seek(time - 1)}
    >
      <StepBack size={15} />
    </button>
    <button
      type="button"
      class="icon-button"
      aria-label={playing
        ? t('Pause playback', '暂停播放')
        : time === total
          ? t('Replay', '重新播放')
          : t('Play timeline', '播放时间轴')}
      title={playing ? t('Pause', '暂停') : time === total ? t('Replay', '重新播放') : t('Play', '播放')}
      onclick={toggle}
    >
      {#if playing}<Pause size={14} fill="currentColor" />{:else if time === total}<RotateCcw size={16} />{:else}<Play
          size={14}
          fill="currentColor"
        />{/if}
    </button>
    <button
      type="button"
      class="icon-button"
      disabled={time >= total}
      aria-label={t('Next second', '前进一秒')}
      title={t('Next second', '前进一秒')}
      onclick={() => seek(time + 1)}
    >
      <StepForward size={15} />
    </button>
  </div>
  <span class="stamp">{stamp(time)}<span> / {stamp(total)}</span></span>
  <label>
    <select bind:value={speed} aria-label={t('Playback speed', '播放速度')}>
      {#each [1, 2, 4, 8] as n (n)}<option value={n}>{n}×</option>{/each}
    </select>
    <ChevronDown size={13} />
  </label>
  <span class="simulation">{t('Browser simulation', '浏览器模拟')}</span>
</div>

<style>
  .bar {
    container-type: inline-size;
    display: flex;
    align-items: center;
    padding-inline: var(--gutter);
    min-block-size: var(--bar);
    gap: 0.75rem;
    border-bottom: 1px solid var(--line);
  }
  .buttons {
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }
  .icon-button {
    color: var(--muted);
  }
  .stamp {
    font: 500 0.84rem/1.5 var(--mono);
    padding-inline-start: 1.25rem;
    border-inline-start: 1px solid var(--edge);
    color: var(--text);
    white-space: nowrap;
  }
  .stamp span {
    padding-inline-start: 0.5rem;
    color: var(--muted);
    font-weight: 400;
  }
  label {
    display: flex;
    align-items: center;
    position: relative;
  }
  select {
    appearance: none;
    color: var(--text);
    font-size: 0.84rem;
    min-block-size: var(--control-size);
    padding: 0.25rem 1.75rem 0.25rem 0.5rem;
    background: var(--paper);
    border-radius: var(--radius);
  }
  label :global(svg) {
    position: absolute;
    right: 0.5rem;
    pointer-events: none;
  }
  select:hover {
    background: var(--soft);
  }
  .simulation {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    white-space: nowrap;
    margin-inline-start: auto;
    color: var(--muted);
    font-size: 0.805rem;
  }
  .simulation::before {
    content: '';
    inline-size: 0.44rem;
    block-size: 0.44rem;
    background: var(--green);
    border-radius: 50%;
  }
  @container (width<36rem) {
    .simulation {
      display: none;
    }
    label {
      margin-inline-start: auto;
    }
  }
  @container (width<25rem) {
    .stamp {
      border: 0;
      padding: 0;
      margin-inline: auto;
      font-size: 0.8125rem;
    }
    .buttons {
      gap: 0;
    }
    label {
      margin-inline-start: 0;
    }
  }
  @container (width<21.25rem) {
    .stamp span {
      display: none;
    }
  }
  @container (width<18rem) {
    .buttons button:first-child {
      display: none;
    }
  }
  @media (width<32rem) {
    .bar {
      min-block-size: 2.75rem;
      gap: 0.25rem;
    }
  }
</style>
