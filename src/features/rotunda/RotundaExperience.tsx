import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Link } from 'react-router-dom'
import { Canvas } from '@react-three/fiber'
import {
  ArrowRight,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Layers,
  Palette,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ROTUNDA_CONFIG, ROTUNDA_SLOTS, SHOWCASE_TEMPLATES } from './rotundaData'
import { RotundaScene, type RotundaPalette } from './RotundaScene'
import {
  clampProgress,
  STAGE_LANDING_PROGRESS,
  stepProgressFromWheel,
} from './scrollProgress'
import { isWebGLSupported, shouldUseLightweightFloor } from './webglSupport'

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia(query).matches
  })

  useEffect(() => {
    const mql = window.matchMedia(query)
    const onChange = (event: MediaQueryListEvent) => setMatches(event.matches)
    setMatches(mql.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [query])

  return matches
}

interface WebGLErrorBoundaryProps {
  onError: () => void
  children: ReactNode
}

interface WebGLErrorBoundaryState {
  hasError: boolean
}

class WebGLErrorBoundary extends Component<
  WebGLErrorBoundaryProps,
  WebGLErrorBoundaryState
> {
  state: WebGLErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch() {
    this.props.onError()
  }

  render() {
    if (this.state.hasError) return null
    return this.props.children
  }
}

function VyoraTopBar({
  palette,
  onTogglePalette,
  showPaletteToggle,
  is2DView,
  canSwitchView,
  onToggleViewMode,
}: {
  palette: RotundaPalette
  onTogglePalette: () => void
  showPaletteToggle: boolean
  is2DView: boolean
  canSwitchView: boolean
  onToggleViewMode: () => void
}) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 px-4 py-4 sm:px-6">
      <div className="pointer-events-auto mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)]/80 bg-[var(--bg-surface)]/75 px-4 py-2.5 backdrop-blur-md">
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 32 32"
            className="h-7 w-7"
            fill="none"
          >
            <rect
              width="32"
              height="32"
              rx="8"
              fill="#0F1115"
              stroke="#262A33"
              strokeWidth="1.5"
            />
            <path
              d="M8 9.5L16 23.5L24 9.5"
              stroke="#6366F1"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="16" cy="10" r="2" fill="#10B981" />
          </svg>
          <span className="text-base font-semibold tracking-wider text-[var(--text-primary)]">
            VYORA
          </span>
        </Link>

        <nav aria-label="Landing navigation" className="flex items-center gap-1.5 sm:gap-2.5">
          {canSwitchView && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onToggleViewMode}
              aria-label={is2DView ? 'Switch to 3D View' : 'Switch to 2D View'}
            >
              {is2DView ? (
                <Box aria-hidden="true" />
              ) : (
                <Layers aria-hidden="true" />
              )}
              <span className="hidden xs:inline sm:inline">
                {is2DView ? '3D View' : '2D View'}
              </span>
            </Button>
          )}
          {showPaletteToggle && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onTogglePalette}
              aria-label={`Switch lighting palette (current: ${palette})`}
              className="hidden sm:inline-flex"
            >
              <Palette aria-hidden="true" />
              {palette === 'spectrum' ? 'Spectrum' : 'Amber'}
            </Button>
          )}
          <Button asChild variant="ghost" size="sm">
            <Link to="/auth">Sign In</Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/app">
              Open Workspace
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </nav>
      </div>
    </header>
  )
}

function WorkspaceHighlights2D({
  webglUnavailableReason,
  canSwitchTo3D,
  onSwitchTo3D,
}: {
  webglUnavailableReason: string | null
  canSwitchTo3D: boolean
  onSwitchTo3D: () => void
}) {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const total = SHOWCASE_TEMPLATES.length

  const stepCarousel = useCallback(
    (delta: number) => {
      setSelectedIndex((prev) => (prev + delta + total) % total)
    },
    [total],
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        stepCarousel(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        stepCarousel(1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [stepCarousel])

  return (
    <div className="min-h-[100dvh] bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <VyoraTopBar
        palette="spectrum"
        onTogglePalette={() => undefined}
        showPaletteToggle={false}
        is2DView
        canSwitchView={canSwitchTo3D}
        onToggleViewMode={onSwitchTo3D}
      />

      <main className="mx-auto max-w-6xl px-6 pb-20 pt-28">
        <section className="max-w-2xl space-y-5">
          <Badge variant="secondary">
            {webglUnavailableReason ?? '2D Workspace Showcase'}
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Own Your Time.{' '}
            <span className="text-[var(--accent-primary)]">Shape Your Life.</span>
          </h1>
          <p className="text-base text-[var(--text-secondary)] sm:text-lg">
            Unify tasks, 15-minute time-blocked scheduling, and deterministic habit tracking
            inside one calm, focused studio workspace.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Button asChild size="lg">
              <Link to="/auth">Create Account</Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link to="/app">Open Workspace</Link>
            </Button>
          </div>
        </section>

        <section aria-label="VYORA feature showcase" className="mt-14 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Workspace Highlights ({selectedIndex + 1} / {total})
            </h2>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => stepCarousel(-1)}
                aria-label="Previous showcase card"
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => stepCarousel(1)}
                aria-label="Next showcase card"
              >
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4">
            {SHOWCASE_TEMPLATES.map((item, idx) => {
              const isSelected = idx === selectedIndex
              return (
                <Card
                  key={item.title}
                  onClick={() => setSelectedIndex(idx)}
                  className={`min-w-[280px] max-w-[340px] shrink-0 snap-start cursor-pointer transition-colors sm:min-w-[320px] ${
                    isSelected
                      ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                      : 'hover:border-[var(--border-strong)]'
                  }`}
                >
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={item.accent === 'cyan' ? 'secondary' : 'default'}>
                        {item.category}
                      </Badge>
                      <span className="text-xs font-medium text-[var(--accent-success-text)]">
                        {item.metric}
                      </span>
                    </div>
                    <CardTitle className="pt-2">{item.title}</CardTitle>
                    <CardDescription>{item.subtitle}</CardDescription>
                  </CardHeader>
                  <CardContent />
                </Card>
              )
            })}
          </div>
        </section>
      </main>
    </div>
  )
}

export default function RotundaExperience() {
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const isNarrowViewport = useMediaQuery('(max-width: 767px)')

  const webglSupported = useMemo(() => isWebGLSupported(), [])
  const useLightweightFloor = useMemo(
    () => isNarrowViewport || shouldUseLightweightFloor(),
    [isNarrowViewport],
  )

  const [manual2DView, setManual2DView] = useState(false)
  const [webglUnavailableReason, setWebglUnavailableReason] = useState<string | null>(
    () => (webglSupported ? null : 'WebGL Unavailable — 2D Fallback'),
  )
  const [activeSlotIndex, setActiveSlotIndex] = useState<number | null>(null)
  const [scrollProgress, setScrollProgress] = useState(0)
  const [palette, setPalette] = useState<RotundaPalette>('spectrum')

  const rootContainerRef = useRef<HTMLDivElement>(null)
  const targetProgressRef = useRef(0)
  const touchLastYRef = useRef<number | null>(null)
  const cleanupCanvasListenersRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    return () => {
      cleanupCanvasListenersRef.current?.()
      cleanupCanvasListenersRef.current = null
    }
  }, [])

  const show2DView = !webglSupported || webglUnavailableReason !== null || manual2DView
  const canSwitchView = webglSupported && webglUnavailableReason === null

  // Unified non-passive wheel & vertical touch swipe scroll controller
  useEffect(() => {
    if (show2DView) return
    const container = rootContainerRef.current
    if (!container) return

    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      targetProgressRef.current = stepProgressFromWheel(
        targetProgressRef.current,
        event.deltaY,
        event.deltaMode,
        window.innerHeight,
      )
    }

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return
      touchLastYRef.current = event.touches[0].clientY
    }

    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length !== 1 || touchLastYRef.current === null) return
      const currentY = event.touches[0].clientY
      const deltaY = touchLastYRef.current - currentY
      touchLastYRef.current = currentY
      event.preventDefault()
      targetProgressRef.current = stepProgressFromWheel(
        targetProgressRef.current,
        deltaY * 1.4,
        0,
        window.innerHeight,
      )
    }

    const onTouchEnd = () => {
      touchLastYRef.current = null
    }

    container.addEventListener('wheel', onWheel, { passive: false })
    container.addEventListener('touchstart', onTouchStart, { passive: true })
    container.addEventListener('touchmove', onTouchMove, { passive: false })
    container.addEventListener('touchend', onTouchEnd, { passive: true })
    container.addEventListener('touchcancel', onTouchEnd, { passive: true })

    return () => {
      container.removeEventListener('wheel', onWheel)
      container.removeEventListener('touchstart', onTouchStart)
      container.removeEventListener('touchmove', onTouchMove)
      container.removeEventListener('touchend', onTouchEnd)
      container.removeEventListener('touchcancel', onTouchEnd)
    }
  }, [show2DView])

  const stepActiveColumn = useCallback((deltaCol: number) => {
    setActiveSlotIndex((prev) => {
      if (prev === null) {
        const defaultRow = 1
        const startCol = deltaCol >= 0 ? 0 : ROTUNDA_CONFIG.COLS - 1
        return defaultRow * ROTUNDA_CONFIG.COLS + startCol
      }
      const current = ROTUNDA_SLOTS[prev]
      const nextCol =
        (current.col + deltaCol + ROTUNDA_CONFIG.COLS) % ROTUNDA_CONFIG.COLS
      return current.row * ROTUNDA_CONFIG.COLS + nextCol
    })
  }, [])

  useEffect(() => {
    if (show2DView) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        stepActiveColumn(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        stepActiveColumn(1)
      } else if (event.key === 'ArrowDown') {
        event.preventDefault()
        targetProgressRef.current = clampProgress(targetProgressRef.current + 0.16)
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        targetProgressRef.current = clampProgress(targetProgressRef.current - 0.16)
      } else if (event.key === 'PageDown') {
        event.preventDefault()
        targetProgressRef.current = clampProgress(targetProgressRef.current + 0.32)
      } else if (event.key === 'PageUp') {
        event.preventDefault()
        targetProgressRef.current = clampProgress(targetProgressRef.current - 0.32)
      } else if (event.key === 'Escape') {
        setActiveSlotIndex(null)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [show2DView, stepActiveColumn])

  if (show2DView) {
    return (
      <WorkspaceHighlights2D
        webglUnavailableReason={webglUnavailableReason}
        canSwitchTo3D={canSwitchView}
        onSwitchTo3D={() => setManual2DView(false)}
      />
    )
  }

  const activeSlot =
    activeSlotIndex !== null ? ROTUNDA_SLOTS[activeSlotIndex] : null

  return (
    <div
      ref={rootContainerRef}
      className="dark relative h-[100dvh] w-full overflow-hidden bg-[#0F1115] text-[#F3F4F6] select-none"
    >
      <VyoraTopBar
        palette={palette}
        onTogglePalette={() =>
          setPalette((prev) => (prev === 'spectrum' ? 'amber' : 'spectrum'))
        }
        showPaletteToggle
        is2DView={false}
        canSwitchView={canSwitchView}
        onToggleViewMode={() => setManual2DView(true)}
      />

      <WebGLErrorBoundary
        onError={() =>
          setWebglUnavailableReason('WebGL Error — 2D Fallback')
        }
      >
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 32, 0.01], fov: 52, near: 0.1, far: 120 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'default',
            failIfMajorPerformanceCaveat: false,
          }}
          onCreated={({ gl }) => {
            cleanupCanvasListenersRef.current?.()
            const domElement = gl.domElement
            let restoreTimer: number | null = null

            const onContextLost = (event: Event) => {
              event.preventDefault()
              if (restoreTimer !== null) window.clearTimeout(restoreTimer)
              restoreTimer = window.setTimeout(() => {
                setWebglUnavailableReason('WebGL Context Lost — 2D Fallback')
              }, 750)
            }

            const onContextRestored = () => {
              if (restoreTimer !== null) {
                window.clearTimeout(restoreTimer)
                restoreTimer = null
              }
            }

            domElement.addEventListener('webglcontextlost', onContextLost, false)
            domElement.addEventListener('webglcontextrestored', onContextRestored, false)

            cleanupCanvasListenersRef.current = () => {
              if (restoreTimer !== null) window.clearTimeout(restoreTimer)
              domElement.removeEventListener('webglcontextlost', onContextLost, false)
              domElement.removeEventListener('webglcontextrestored', onContextRestored, false)
            }
          }}
        >
          <RotundaScene
            targetProgressRef={targetProgressRef}
            activeSlotIndex={activeSlotIndex}
            onSelectSlot={setActiveSlotIndex}
            onScrollProgress={setScrollProgress}
            palette={palette}
            useLightweightFloor={useLightweightFloor}
            prefersReducedMotion={prefersReducedMotion}
          />
        </Canvas>
      </WebGLErrorBoundary>

      {/* Bottom-center interactive Scroll Down / enter button during initial entry (p < 0.08) */}
      {scrollProgress < 0.08 && activeSlot === null && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-7 z-20 flex flex-col items-center gap-1.5 text-center transition-opacity duration-300"
        >
          <button
            type="button"
            onClick={() => {
              targetProgressRef.current = STAGE_LANDING_PROGRESS
            }}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-4 py-2 text-xs font-medium tracking-wide text-[var(--text-primary)] backdrop-blur-md transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-elevated)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          >
            <span>Scroll to enter</span>
            <ChevronDown
              aria-hidden="true"
              className="h-4 w-4 animate-bounce text-[var(--accent-primary)]"
            />
          </button>
        </div>
      )}

      {/* Subtle browse hint once inside the rotunda */}
      {scrollProgress >= 0.7 && activeSlot === null && (
        <div className="pointer-events-none fixed bottom-6 left-4 z-20 sm:left-6">
          <div className="rounded-xl border border-[var(--border-subtle)]/80 bg-[var(--bg-surface)]/75 px-3.5 py-2 text-xs text-[var(--text-muted)] backdrop-blur-md">
            Click any screen or press <kbd className="text-[var(--text-primary)]">←</kbd>{' '}
            <kbd className="text-[var(--text-primary)]">→</kbd> to inspect
          </div>
        </div>
      )}

      {/* Bottom-left Active Screen HUD */}
      {activeSlot && (
        <aside
          aria-label="Selected screen details"
          className="pointer-events-none fixed bottom-5 left-4 right-4 z-30 sm:bottom-6 sm:left-6 sm:right-auto sm:w-[380px]"
        >
          <Card
            style={{ borderColor: activeSlot.accentHex }}
            className="pointer-events-auto bg-[var(--bg-surface)]/90 shadow-2xl backdrop-blur-lg"
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge
                    variant="outline"
                    style={{
                      borderColor: activeSlot.accentHex,
                      color: activeSlot.accentHex,
                    }}
                  >
                    {activeSlot.category}
                  </Badge>
                  <span className="text-xs font-medium text-[var(--text-muted)]">
                    {activeSlot.metric}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setActiveSlotIndex(null)}
                  aria-label="Return screen to wall"
                  className="h-7 w-7"
                >
                  <X aria-hidden="true" />
                </Button>
              </div>
              <CardTitle className="pt-1 text-base sm:text-lg">
                {activeSlot.title}
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                {activeSlot.subtitle}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)]/70 pt-3">
              <span className="text-xs text-[var(--text-muted)]">
                ← / → to flip · Esc to close
              </span>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => stepActiveColumn(-1)}
                  aria-label="Previous screen"
                  className="h-8 w-8"
                >
                  <ChevronLeft aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => stepActiveColumn(1)}
                  aria-label="Next screen"
                  className="h-8 w-8"
                >
                  <ChevronRight aria-hidden="true" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </aside>
      )}
    </div>
  )
}
