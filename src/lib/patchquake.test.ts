import { describe, expect, it } from 'vitest'
import { createPatchquake, injectWeirdNote, inspectRoom, patchRoom, replayWithGhosts, sanitizeNote, summarize } from './patchquake'

describe('patchquake engine', () => {
  it('creates deterministic apartment state', () => {
    const a = createPatchquake(706)
    const b = createPatchquake(706)
    expect(a.rooms.map((room) => room.tension)).toEqual(b.rooms.map((room) => room.tension))
    expect(a.rooms).toHaveLength(9)
  })

  it('patching a room repairs target and displaces neighbors', () => {
    const before = inspectRoom(createPatchquake(706), 'elevator')
    const after = patchRoom(before, 'elevator', 'debug-rivet')
    const elevator = after.rooms.find((room) => room.id === 'elevator')!
    const neighbor = after.rooms.find((room) => room.id === 'lobby')!
    expect(elevator.repaired).toBe(true)
    expect(elevator.scars.length).toBeGreaterThan(0)
    expect(neighbor.x).not.toBe(neighbor.baseX)
    expect(after.logs.some((log) => log.kind === 'ripple')).toBe(true)
  })

  it('sanitizes hostile note but preserves it as a scar', () => {
    const after = injectWeirdNote(createPatchquake(1), '<<img src=x onerror=alert(1)>>床')
    expect(after.note).not.toContain('<')
    expect(after.note).toContain('img')
    expect(after.rooms.find((room) => room.id === after.selected)?.scars.at(-1)).toContain('濡れ札')
  })

  it('replay carries ghost state into second run', () => {
    const patched = patchRoom(createPatchquake(2), 'kitchen', 'brace')
    const replayed = replayWithGhosts(patched)
    expect(replayed.run).toBe(2)
    expect(summarize(replayed).displaced).toBeGreaterThan(0)
    expect(replayed.logs[0].text).toContain('二周目')
  })

  it('sanitizeNote limits length', () => {
    expect(sanitizeNote('<>'.repeat(80))).toHaveLength(120)
  })
})
