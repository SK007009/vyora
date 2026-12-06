import { describe, expect, it } from 'vitest'
import { isSafariUserAgent, isWebGLSupported } from './webglSupport'

describe('isWebGLSupported', () => {
  it('returns true when webgl2 context succeeds with failIfMajorPerformanceCaveat=false', () => {
    const calls: Array<{ id: string; attrs?: Record<string, unknown> }> = []
    const supported = isWebGLSupported(() => ({
      getContext: (id, attrs) => {
        calls.push({ id, attrs })
        return id === 'webgl2' ? {} : null
      },
    }))

    expect(supported).toBe(true)
    expect(calls).toEqual([
      { id: 'webgl2', attrs: { failIfMajorPerformanceCaveat: false } },
    ])
  })

  it('falls back to webgl when webgl2 is unavailable', () => {
    const calls: string[] = []
    const supported = isWebGLSupported(() => ({
      getContext: (id) => {
        calls.push(id)
        return id === 'webgl' ? {} : null
      },
    }))

    expect(supported).toBe(true)
    expect(calls).toEqual(['webgl2', 'webgl'])
  })

  it('returns false when no WebGL context exists or getContext throws', () => {
    expect(
      isWebGLSupported(() => ({
        getContext: () => null,
      })),
    ).toBe(false)

    expect(
      isWebGLSupported(() => ({
        getContext: () => {
          throw new Error('GPU blocked')
        },
      })),
    ).toBe(false)

    expect(isWebGLSupported(() => null)).toBe(false)
  })
})

describe('isSafariUserAgent', () => {
  it('identifies desktop/iOS Safari while excluding Chrome, Brave, Edge, and Firefox', () => {
    expect(
      isSafariUserAgent(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
      ),
    ).toBe(true)
    expect(
      isSafariUserAgent(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
      ),
    ).toBe(true)
    expect(
      isSafariUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      ),
    ).toBe(false)
    expect(
      isSafariUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0',
      ),
    ).toBe(false)
  })
})
