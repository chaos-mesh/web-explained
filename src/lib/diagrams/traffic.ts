import type { Connection } from './model'

// These packets illustrate individual operations. The chart uses the simulated
// averages, never the number of symbols that fit on a particular screen.
function affected(index: number, rate: number) {
  // One deterministic cycle per 100 operations. Start with a hit so even a
  // 5% rule has a visible example when the user jumps straight to injection.
  return (index * rate) % 100 < rate
}

const clamp = (value: number) => Math.max(0, Math.min(1, value))

export function packets(link: Connection, seconds: number, short = false) {
  const { effect, rate = 100, delay = 0 } = link
  const gated = effect === 'delay' || effect === 'netem' || effect === 'bandwidth'
  // Slow time down for the diagram so a millisecond delay can be seen. The
  // spacing also keeps queued packets distinct on short vertical routes.
  const period = (gated ? 1.6 + Math.min(2, delay / 250) : 2) * (short ? 0.7 : 1)
  const stop = short ? 0.28 : 0.38
  // At injection, one packet already shows the effect and the next is entering.
  const clock = seconds / period + 0.64
  const slots = short ? [clock] : [clock, clock + 0.5]
  return slots.map((tick, slot) => {
    const index = slots.length * Math.floor(tick) - slot
    const age = tick % 1
    const hit = affected(index, rate)
    const lost = hit && (effect === 'loss' || effect === 'netem' || effect === 'error')
    const stopped = effect === 'partition' || lost
    const damaged = hit && effect === 'corrupt' && age >= 0.4
    const duplicate = hit && effect === 'duplicate' && age >= 0.36
    const slow = gated && !lost && (effect !== 'delay' || hit)
    let progress = age
    if (stopped) progress = Math.min(stop, age)
    else if (slow && effect !== 'bandwidth') {
      const hold = Math.min(0.46, delay / (delay + 450))
      // A packet waits midway before continuing at its original speed.
      progress = age < 0.5 ? Math.min(0.5, age / (1 - hold)) : Math.max(0.5, (age - hold) / (1 - hold))
    }
    const opacity = clamp(age / 0.1) * clamp(((stopped ? 0.73 : 1) - age) / 0.15)
    return {
      index,
      progress,
      opacity,
      damaged,
      slow,
      rejected: (lost && age >= stop) || (damaged && age >= 0.84),
      copy: duplicate ? clamp((age - 0.36) / 0.14) * clamp((0.96 - age) / 0.16) : 0,
    }
  })
}
