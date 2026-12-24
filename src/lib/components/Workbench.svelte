<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion'
  import { useText } from '#lib/i18n/context.js'
  import { afterNavigate, goto } from '$app/navigation'
  import { routeFor } from '#lib'
  import type { Lab } from '#lib/lab/catalog.js'
  import { defaultReplicas, settingsFor, serialize, type Field, type Value } from '#lib/lab/settings.js'
  import { simulate } from '#lib/lab/simulation.js'
  import { oneShot } from '#lib/lab/timeline.js'
  import { guideFor, eventLog } from '#lib/lab/guide.js'
  import Topology from './Topology.svelte'
  import Observations from './Observations.svelte'
  import Lesson from './Lesson.svelte'
  import Transport from './Transport.svelte'
  import Manifest from './Manifest.svelte'
  import Events from './Events.svelte'

  const t = useText()
  let { lab }: { lab: Lab } = $props()
  let settings = $state.raw(settingsFor([]))
  // Keep edits to the other service local to this lesson. Links describe the active target.
  let previousReplicas = $state.raw(defaultReplicas)
  const replicaCounts = $derived(
    lab.fields.includes('replicas') ? { ...previousReplicas, [settings.service]: settings.replicas } : undefined,
  )
  let simulation = $derived(simulate(lab.id, settings, t))
  let steps = $derived(guideFor(lab, settings, simulation, t))
  let time = $state(0)
  // The playhead and moving packets are continuous. The scene, story and
  // events only depend on the sample at the current whole second.
  let position = $derived(Math.min(time, simulation.total))
  let current = $derived(Math.floor(position))
  let point = $derived(simulation.samples[current])
  let playing = $state(false)
  let scrubbing = $state(false)
  let speed = $state(1)
  let index = $derived(steps.findLastIndex((s) => s.time <= current))
  let step = $derived(steps[index])
  const eventsAt = $derived(eventLog(lab, settings, simulation, t))
  let changed = $state<Field>()
  // Editing previews the new settings. Only an explicit seek or pause sets a resume point.
  const playback = $derived.by(() => {
    if (playing) return 'pause'
    if (changed || position === 0) return 'run'
    return position === simulation.total ? 'replay' : 'resume'
  })

  afterNavigate(({ type, shallow }) => {
    if (type === 'goto' && shallow) return
    const incoming = settingsFor(lab.fields, new URLSearchParams(location.search))
    if (lab.fields.some((key) => incoming[key] !== settings[key])) {
      settings = incoming
      previousReplicas = defaultReplicas
      time = 0
      playing = false
      changed = undefined
    }
  })

  function configure(key?: Field, value?: Value) {
    if (key && settings[key] === value) return
    playing = false
    const editingInjection = step.stage === 'injection'
    changed = key
    const next = key ? { ...settings, [key]: value } : settingsFor(lab.fields)
    if (!key) previousReplicas = defaultReplicas
    if (key === 'service' && replicaCounts) {
      previousReplicas = replicaCounts
      next.replicas = previousReplicas[next.service]
    }
    settings = next
    // Only preview a fault when editing it. A shorter window may no longer contain the old time.
    if (!key) time = 0
    else if (editingInjection) time = simulation.preview
    void goto(routeFor(lab.id, serialize(lab.fields, settings).toString()), { shallow: true, replace: true })
  }

  function seek(at: number) {
    changed = undefined
    time = Math.min(simulation.total, Math.max(0, at))
  }

  function toggle() {
    if (playback === 'run' || playback === 'replay') time = 0
    changed = undefined
    playing = !playing
  }

  function toggleFromLesson() {
    toggle()
    if (playing && matchMedia('(width < 48rem)').matches) {
      document.getElementById('topology')?.scrollIntoView({
        behavior: prefersReducedMotion.current ? 'instant' : 'smooth',
      })
    }
  }

  $effect(() => {
    // While dragging, the slider drives the playhead without changing the playback state.
    if (!playing || scrubbing) return
    const rate = speed
    let previous = performance.now()
    function advance(now: number) {
      const elapsed = Math.max(0, now - previous)
      previous = now
      time = Math.min(simulation.total, position + (elapsed * rate) / 1000)
      if (time === simulation.total) playing = false
      else frame = requestAnimationFrame(advance)
    }
    let frame = requestAnimationFrame(advance)
    return () => cancelAnimationFrame(frame)
  })

  function keyboard(e: KeyboardEvent) {
    if (e.target !== document.body || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) toggle()
    }
    if (e.key === 'ArrowRight') seek(current + 1)
    if (e.key === 'ArrowLeft') seek(current - 1)
  }
</script>

<svelte:window onkeydown={keyboard} />
<svelte:document
  onvisibilitychange={() => {
    if (document.hidden) playing = false
  }}
/>
<Lesson
  {lab}
  {settings}
  {replicaCounts}
  {steps}
  {index}
  {seek}
  {playback}
  toggle={toggleFromLesson}
  change={configure}
  reset={() => configure()}
/>
<Topology
  {settings}
  position={playback === 'run' ? null : position}
  {point}
  {simulation}
  id={lab.id}
  targets={step.targets}
/>
<Manifest {lab} {settings} {changed} stage={step.stage} />
<div class="results">
  <Transport time={current} total={simulation.total} bind:speed {playing} {seek} {toggle} />
  <Observations {simulation} {point} {position} pod={!!replicaCounts} instant={oneShot(lab.id)} bind:scrubbing {seek} />
</div>
<Events log={eventsAt(current)} {seek} />

<style>
  .results {
    grid-area: results;
    min-width: 0;
    min-height: 0;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    border-top: 1px solid var(--edge);
  }
  @media (width<48rem) {
    .results {
      min-block-size: clamp(13rem, 100svh - var(--header) - 25rem, 17rem);
    }
  }
</style>
