import { describe, expect, it } from 'vitest'
import { packets } from './traffic'

describe('packet animation', () => {
  it('shows the requested share of affected packets, starting with a hit', () => {
    for (const rate of [5, 25, 30, 50, 95, 100]) {
      const link = { effect: 'corrupt' as const, rate }
      const sequence = Array.from(
        { length: 100 },
        (_, second) => packets(link, second).find((p) => p.index === second)?.damaged,
      )
      expect(sequence[0]).toBe(true)
      expect(sequence.filter(Boolean)).toHaveLength(rate)
    }
  })

  it('damages a packet in flight and rejects it at the receiver, while loss stops mid-link', () => {
    const corrupt = { effect: 'corrupt' as const, rate: 100 }
    const start = packets(corrupt, 0)[1]
    const transit = packets(corrupt, 1)[1]
    const end = packets(corrupt, 1.5)[1]
    expect(start).toMatchObject({ damaged: false, rejected: false })
    expect(transit).toMatchObject({ damaged: true, rejected: false })
    expect(end.rejected).toBe(true)
    expect(end.progress).toBeGreaterThan(0.8)
    for (const short of [true, false]) {
      const dropped = packets({ effect: 'loss' }, 0, short)[0]
      expect(dropped).toMatchObject({ damaged: false, rejected: true })
      expect(dropped.progress).toBeLessThan(0.5)
      expect(packets({ effect: 'partition' }, 0, short)[0].progress).toBeLessThan(0.5)
    }
  })

  it('splits off a copy for matching packets only and fades it before delivery', () => {
    const link = { effect: 'duplicate' as const, rate: 50 }
    expect(packets(link, 0)[0].copy).toBe(1)
    expect(packets(link, 0.65)[0].copy).toBe(0)
    expect(packets(link, 1)[1].copy).toBe(0)
  })

  it('holds delayed traffic and only delays the surviving packets in a netem rule', () => {
    const link = { effect: 'netem' as const, rate: 30, delay: 200 }
    const [lost, delivered] = packets(link, 0)
    expect(lost).toMatchObject({ slow: false, rejected: true })
    expect(delivered).toMatchObject({ slow: true, rejected: false })
    expect(packets({ ...link, rate: 100 }, 0).some((p) => p.slow)).toBe(false)
    const delay = { effect: 'delay' as const, delay: 400 }
    expect(packets(delay, 0)[0].progress).toBe(0.5)
    expect(packets(delay, 0.16)[0].progress).toBe(0.5)
    const transfer = (delay: number) => packets({ effect: 'bandwidth', delay }, 0.2)[1].progress
    expect(transfer(640)).toBeLessThan(transfer(80))
  })
})
