import { describe, expect, it } from 'vitest'
import {
  getSupportedTimeZones,
  isValidTimeZone,
  resolveInitialTimezoneSync,
} from './dateUtils'

describe('dateUtils timezone helpers', () => {
  it('validates real IANA timezones and rejects invalid strings', () => {
    expect(isValidTimeZone('UTC')).toBe(true)
    expect(isValidTimeZone('Asia/Kolkata')).toBe(true)
    expect(isValidTimeZone('America/New_York')).toBe(true)
    expect(isValidTimeZone('')).toBe(false)
    expect(isValidTimeZone('Mars/Olympus_Mons')).toBe(false)
  })

  it('auto-syncs only when profile timezone is still UTC and browser zone differs', () => {
    expect(resolveInitialTimezoneSync('UTC', 'Asia/Kolkata')).toBe('Asia/Kolkata')
    expect(resolveInitialTimezoneSync('UTC', 'UTC')).toBeNull()
    expect(resolveInitialTimezoneSync('Europe/London', 'Asia/Kolkata')).toBeNull()
    expect(resolveInitialTimezoneSync('UTC', 'Invalid/Zone')).toBeNull()
  })

  it('always includes UTC and any valid extra zone in supported timezones', () => {
    const zones = getSupportedTimeZones('America/Los_Angeles')
    expect(zones).toContain('UTC')
    expect(zones).toContain('America/Los_Angeles')
  })
})
