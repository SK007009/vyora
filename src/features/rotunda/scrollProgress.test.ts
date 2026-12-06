import { describe, expect, it } from 'vitest'
import { getRowColor, ROTUNDA_SLOTS, ROW_COLORS } from './rotundaData'
import {
  clampProgress,
  normalizeWheelDelta,
  stepProgressFromWheel,
} from './scrollProgress'

describe('per-row cylinder color spectrum', () => {
  it('assigns 10 distinct colors to rows 0 through 9', () => {
    expect(ROW_COLORS).toHaveLength(10)
    expect(new Set(ROW_COLORS).size).toBe(10)
    expect(getRowColor(0)).toBe('#06B6D4')
    expect(getRowColor(1)).toBe('#10B981')
    expect(getRowColor(2)).toBe('#8B5CF6')
    expect(getRowColor(9)).toBe('#EAB308')

    // Verify slots inherit their exact row color
    for (const slot of ROTUNDA_SLOTS) {
      expect(slot.accentHex).toBe(ROW_COLORS[slot.row])
    }
  })
})

describe('scrollProgress wheel normalization & clamping', () => {
  it('normalizes pixel, line, and page wheel deltaModes', () => {
    expect(normalizeWheelDelta(100, 0)).toBe(100)
    expect(normalizeWheelDelta(3, 1)).toBe(108)
    expect(normalizeWheelDelta(1, 2, 1000)).toBe(850)
  })

  it('reaches the floor behind the silhouette within 5 standard wheel notches and clamps to [0, 1]', () => {
    let p = 0
    for (let i = 0; i < 5; i += 1) {
      p = stepProgressFromWheel(p, 100, 0)
    }
    expect(p).toBeGreaterThanOrEqual(0.72)
    expect(p).toBeLessThan(1.0)

    // Scrolling up clamps cleanly at 0; scrolling far down clamps cleanly at 1
    expect(stepProgressFromWheel(0.05, -200, 0)).toBe(0)
    expect(stepProgressFromWheel(0.95, 300, 0)).toBe(1)
    expect(clampProgress(NaN)).toBe(0)
  })
})
