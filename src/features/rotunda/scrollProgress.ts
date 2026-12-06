export const WHEEL_SCROLL_FULL_RANGE_PX = 680
export const STAGE_LANDING_PROGRESS = 0.75

/** Clamps normalized scroll progress strictly to [0, 1]. */
export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(1, value))
}

/**
 * Normalizes WheelEvent deltaY across pixel (0), line (1), and page (2) deltaModes
 * into consistent pixel-equivalent units.
 */
export function normalizeWheelDelta(
  deltaY: number,
  deltaMode: number,
  viewportHeight: number = 800,
): number {
  if (!Number.isFinite(deltaY)) return 0
  if (deltaMode === 1) return deltaY * 36
  if (deltaMode === 2) return deltaY * Math.max(400, viewportHeight * 0.85)
  return deltaY
}

/**
 * Advances targetProgress [0, 1] from a wheel delta so ~4-6 mouse wheel notches
 * smoothly descend from top (0.0) to the rotunda floor (0.72+).
 */
export function stepProgressFromWheel(
  currentTarget: number,
  deltaY: number,
  deltaMode: number,
  viewportHeight: number = 800,
): number {
  const pxDelta = normalizeWheelDelta(deltaY, deltaMode, viewportHeight)
  return clampProgress(currentTarget + pxDelta / WHEEL_SCROLL_FULL_RANGE_PX)
}
