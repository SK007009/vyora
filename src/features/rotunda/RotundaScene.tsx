import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { MeshReflectorMaterial } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { getColumnTransform, shortestAngleDelta } from './createCurvedTile'
import { ROTUNDA_CONFIG, ROTUNDA_SLOTS } from './rotundaData'
import { buildFloorGlowTexture } from './rotundaTextures'
import { ScreenWall } from './ScreenWall'

export type RotundaPalette = 'spectrum' | 'amber'

interface RotundaSceneProps {
  targetProgressRef: MutableRefObject<number>
  activeSlotIndex: number | null
  onSelectSlot: (index: number | null) => void
  onScrollProgress: (progress: number) => void
  palette: RotundaPalette
  useLightweightFloor: boolean
  prefersReducedMotion: boolean
}

const PALETTES = {
  spectrum: {
    voidHex: '#0B1124',
    spotlightHex: '#A78BFA',
    rimHex: '#22D3EE',
    hemiSkyHex: '#C4B5FD',
    hemiGroundHex: '#06B6D4',
    floorHex: '#152042',
    outerRingHex: '#06B6D4',
    midRingHex: '#8B5CF6',
    innerRingHex: '#10B981',
  },
  amber: {
    voidHex: '#120D08',
    spotlightHex: '#F5C98B',
    rimHex: '#FFCF96',
    hemiSkyHex: '#FDE68A',
    hemiGroundHex: '#F59E0B',
    floorHex: '#332619',
    outerRingHex: '#FFCF96',
    midRingHex: '#F59E0B',
    innerRingHex: '#FDE68A',
  },
} as const

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

function SilhouetteFigure() {
  const figureMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#070912',
        roughness: 0.92,
        metalness: 0.08,
      }),
    [],
  )

  useEffect(() => {
    return () => {
      figureMaterial.dispose()
    }
  }, [figureMaterial])

  return (
    <group position={[0, 0, 0.8]} rotation={[0, 0, 0]}>
      {/* Head */}
      <mesh position={[0, 1.66, 0]} material={figureMaterial}>
        <sphereGeometry args={[0.13, 18, 18]} />
      </mesh>
      {/* Torso */}
      <mesh position={[0, 1.18, 0]} material={figureMaterial}>
        <capsuleGeometry args={[0.19, 0.48, 8, 16]} />
      </mesh>
      {/* Left & Right Legs */}
      <mesh position={[-0.1, 0.44, 0]} material={figureMaterial}>
        <capsuleGeometry args={[0.075, 0.68, 6, 12]} />
      </mesh>
      <mesh position={[0.1, 0.44, 0]} material={figureMaterial}>
        <capsuleGeometry args={[0.075, 0.68, 6, 12]} />
      </mesh>
    </group>
  )
}

export function RotundaScene({
  targetProgressRef,
  activeSlotIndex,
  onSelectSlot,
  onScrollProgress,
  palette,
  useLightweightFloor,
  prefersReducedMotion,
}: RotundaSceneProps) {
  const { camera } = useThree()
  const cylinderRef = useRef<THREE.Group>(null)
  const lookAtTarget = useRef(new THREE.Vector3(0, 0, 0))
  const desiredPos = useRef(new THREE.Vector3(0, 32, 0.01))
  const desiredLook = useRef(new THREE.Vector3(0, 0, 0))
  const currentProgressRef = useRef(0)
  const lastReportedProgress = useRef(-1)
  const currentCylinderRot = useRef(0)

  const colors = PALETTES[palette]

  const floorGlowTexture = useMemo(
    () => buildFloorGlowTexture(palette),
    [palette],
  )

  useEffect(() => {
    return () => {
      floorGlowTexture.dispose()
    }
  }, [floorGlowTexture])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const damp = 1 - Math.exp(-7 * dt)

    // Smoothly damp currentProgress toward unified targetProgressRef [0, 1]
    const targetP = THREE.MathUtils.clamp(targetProgressRef.current, 0, 1)
    currentProgressRef.current = THREE.MathUtils.lerp(
      currentProgressRef.current,
      targetP,
      damp,
    )
    if (Math.abs(targetP - currentProgressRef.current) < 0.0004) {
      currentProgressRef.current = targetP
    }

    const p = currentProgressRef.current
    if (Math.abs(p - lastReportedProgress.current) > 0.01) {
      lastReportedProgress.current = p
      onScrollProgress(p)
    }

    // If user clicked a screen or pressed Left/Right arrow keys, frame the wall directly.
    const forceStageThreeFrame = activeSlotIndex !== null

    if (forceStageThreeFrame || p >= 0.72) {
      // Stage 3: Pull-Off & Browse
      desiredPos.current.set(0, 2.1, 4.4)
      desiredLook.current.set(0, 2.8, -ROTUNDA_CONFIG.RADIUS)
    } else if (p >= 0.55) {
      // Stage 2: Landing Behind Figure
      const t2 = smoothstep(0.55, 0.72, p)
      desiredPos.current.set(
        0,
        THREE.MathUtils.lerp(4.2, 2.1, t2),
        THREE.MathUtils.lerp(1.6, 4.4, t2),
      )
      desiredLook.current.set(
        0,
        THREE.MathUtils.lerp(0, 2.8, t2),
        THREE.MathUtils.lerp(0, -ROTUNDA_CONFIG.RADIUS, t2),
      )
    } else {
      // Stage 1: Shaft Fall & Roll (0.00 -> 0.55)
      const t1 = THREE.MathUtils.clamp(p / 0.55, 0, 1)
      const easedFall = 1 - Math.pow(1 - t1, 2.2)
      desiredPos.current.set(
        0,
        THREE.MathUtils.lerp(32, 4.2, easedFall),
        THREE.MathUtils.lerp(0.01, 1.6, smoothstep(0.35, 1.0, t1)),
      )
      desiredLook.current.set(0, 0, 0)
    }

    camera.position.lerp(desiredPos.current, damp)
    lookAtTarget.current.lerp(desiredLook.current, damp)
    camera.lookAt(lookAtTarget.current)

    // Dynamic FOV warp during Stage 1 shaft fall (52 -> 72 -> 52),
    // disabled when prefers-reduced-motion is active.
    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov =
        !prefersReducedMotion && !forceStageThreeFrame && p < 0.55
          ? 52 + 20 * Math.sin(THREE.MathUtils.clamp(p / 0.55, 0, 1) * Math.PI)
          : 52
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, damp)
        camera.updateProjectionMatrix()
      }
    }

    // Cylinder rotation: shortest-angle wrap-around when a slot is active;
    // dampened spin speed when prefers-reduced-motion is active.
    const cylinder = cylinderRef.current
    if (cylinder) {
      const stageOneSpinRad = prefersReducedMotion ? Math.PI * 0.35 : Math.PI * 1.4
      const stageThreeBrowseRad = prefersReducedMotion ? Math.PI * 0.25 : Math.PI * 0.85

      if (activeSlotIndex !== null) {
        const slot = ROTUNDA_SLOTS[activeSlotIndex]
        const { phi } = getColumnTransform(slot.col, ROTUNDA_CONFIG.COLS, ROTUNDA_CONFIG.RADIUS)
        const shortest = shortestAngleDelta(currentCylinderRot.current, phi)
        currentCylinderRot.current += shortest * damp
      } else if (p < 0.55) {
        const t1 = THREE.MathUtils.clamp(p / 0.55, 0, 1)
        const targetSpin = t1 * stageOneSpinRad
        currentCylinderRot.current = THREE.MathUtils.lerp(
          currentCylinderRot.current,
          targetSpin,
          damp,
        )
      } else if (p >= 0.72) {
        const t3 = (p - 0.72) / 0.28
        const targetBrowse = stageOneSpinRad + t3 * stageThreeBrowseRad
        currentCylinderRot.current = THREE.MathUtils.lerp(
          currentCylinderRot.current,
          targetBrowse,
          damp,
        )
      }

      cylinder.rotation.y = currentCylinderRot.current
    }
  })

  return (
    <>
      <color attach="background" args={[colors.voidHex]} />
      <fog attach="fog" args={[colors.voidHex, 28, 76]} />

      {/* Bright multi-source lighting so all 10 spectrum layers stay crisp & vivid */}
      <ambientLight intensity={0.68} />
      <hemisphereLight
        args={[colors.hemiSkyHex, colors.hemiGroundHex, 0.9]}
      />
      <spotLight
        position={[0, 34, 0]}
        angle={0.68}
        penumbra={0.85}
        intensity={290}
        distance={75}
        color={colors.spotlightHex}
      />
      <pointLight
        position={[0, 6, -3]}
        intensity={32}
        distance={32}
        color={colors.rimHex}
      />
      <pointLight
        position={[0, 2.5, 5.5]}
        intensity={14}
        distance={22}
        color={colors.spotlightHex}
      />

      {/* Illuminated radial stage glow disc on circular floor */}
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[ROTUNDA_CONFIG.RADIUS, 72]} />
        <meshBasicMaterial
          map={floorGlowTexture}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Concentric glowing stage rings */}
      <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[ROTUNDA_CONFIG.RADIUS - 0.35, ROTUNDA_CONFIG.RADIUS - 0.05, 96]} />
        <meshBasicMaterial color={colors.outerRingHex} transparent opacity={0.75} />
      </mesh>
      <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.4, 5.56, 72]} />
        <meshBasicMaterial color={colors.midRingHex} transparent opacity={0.62} />
      </mesh>
      <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.1, 2.26, 64]} />
        <meshBasicMaterial color={colors.innerRingHex} transparent opacity={0.72} />
      </mesh>

      {/* Reflective obsidian floor (desktop non-Safari) / lightweight fallback (touch, mobile, Safari) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[ROTUNDA_CONFIG.RADIUS + 4, 72]} />
        {useLightweightFloor ? (
          <meshStandardMaterial
            color={colors.floorHex}
            roughness={0.28}
            metalness={0.78}
          />
        ) : (
          <MeshReflectorMaterial
            blur={[300, 80]}
            resolution={512}
            mixBlur={1}
            mixStrength={36}
            roughness={0.32}
            depthScale={1.0}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color={colors.floorHex}
            metalness={0.7}
          />
        )}
      </mesh>

      {/* Matte-black silhouetted observer standing on the illuminated stage */}
      <SilhouetteFigure />

      {/* 180-slot 10-layer colorful cylindrical gallery */}
      <group ref={cylinderRef}>
        <ScreenWall activeSlotIndex={activeSlotIndex} onSelectSlot={onSelectSlot} />
      </group>
    </>
  )
}
