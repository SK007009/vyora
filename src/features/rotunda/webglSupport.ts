export interface CanvasLike {
  getContext: (
    contextId: string,
    attributes?: Record<string, unknown>,
  ) => unknown
}

const WEBGL_CONTEXT_ATTRIBUTES = {
  failIfMajorPerformanceCaveat: false,
} as const

/**
 * Checks whether the browser supports WebGL2 or WebGL1 without failing on
 * software/low-power performance caveats.
 */
export function isWebGLSupported(
  createCanvas?: () => CanvasLike | null,
): boolean {
  try {
    const canvas = createCanvas
      ? createCanvas()
      : typeof document !== 'undefined'
        ? document.createElement('canvas')
        : null

    if (!canvas) return false

    const gl2 = canvas.getContext('webgl2', WEBGL_CONTEXT_ATTRIBUTES)
    if (gl2) return true

    const gl1 =
      canvas.getContext('webgl', WEBGL_CONTEXT_ATTRIBUTES) ||
      canvas.getContext('experimental-webgl', WEBGL_CONTEXT_ATTRIBUTES)
    return Boolean(gl1)
  } catch {
    return false
  }
}

export function isSafariUserAgent(userAgent: string): boolean {
  if (!userAgent) return false
  return (
    /Safari/i.test(userAgent) &&
    !/Chrome|Chromium|CriOS|FxiOS|Edg|EdgiOS|OPR|Android/i.test(userAgent)
  )
}

/**
 * Returns true on mobile, touch, or Safari environments where multi-pass
 * MeshReflectorMaterial can lag or blank out, so a lightweight floor mesh is used.
 */
export function shouldUseLightweightFloor(): boolean {
  if (typeof window === 'undefined') return false

  const isNarrow = window.matchMedia('(max-width: 767px)').matches
  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches
  const hasTouch =
    typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0
  const isSafari =
    typeof navigator !== 'undefined' && isSafariUserAgent(navigator.userAgent)

  return isNarrow || isCoarsePointer || hasTouch || isSafari
}
