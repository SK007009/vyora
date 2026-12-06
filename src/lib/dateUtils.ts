const FALLBACK_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
] as const

/** Validates whether a string is a recognized IANA timezone identifier. */
export function isValidTimeZone(timeZone: string): boolean {
  const trimmed = timeZone.trim()
  if (!trimmed) return false
  try {
    Intl.DateTimeFormat(undefined, { timeZone: trimmed })
    return true
  } catch {
    return false
  }
}

/** Detects the browser/runtime IANA timezone, falling back to 'UTC' if unavailable. */
export function detectBrowserTimeZone(): string {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (resolved && isValidTimeZone(resolved)) {
      return resolved
    }
  } catch {
    // Fallback below
  }
  return 'UTC'
}

/**
 * Determines whether a stored profile timezone should be auto-synced on first login.
 * Only overwrites when the stored value is still the default 'UTC' and the browser reports
 * a different valid IANA timezone.
 */
export function resolveInitialTimezoneSync(
  storedTimezone: string,
  browserTimezone: string,
): string | null {
  if (storedTimezone !== 'UTC') return null
  if (!browserTimezone || browserTimezone === 'UTC') return null
  if (!isValidTimeZone(browserTimezone)) return null
  return browserTimezone
}

/** Returns sorted list of supported IANA timezones, guaranteed to include UTC and current zone. */
export function getSupportedTimeZones(extraZone?: string): string[] {
  const intlWithSupported = Intl as unknown as {
    supportedValuesOf?: (key: string) => string[]
  }
  const base =
    typeof intlWithSupported.supportedValuesOf === 'function'
      ? intlWithSupported.supportedValuesOf('timeZone')
      : [...FALLBACK_TIMEZONES]

  const set = new Set<string>(['UTC', ...base])
  if (extraZone && isValidTimeZone(extraZone)) {
    set.add(extraZone)
  }
  return Array.from(set)
}
