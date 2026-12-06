import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import {
  createAtlasTileGeometry,
  createCurvedTile,
  getColumnTransform,
} from './createCurvedTile'
import {
  ROTUNDA_CONFIG,
  ROTUNDA_SLOTS,
  ROW_COLORS,
  type RotundaSlot,
} from './rotundaData'
import { buildHeroScreenTexture, buildWallTextureAtlases } from './rotundaTextures'

interface ScreenWallProps {
  activeSlotIndex: number | null
  onSelectSlot: (index: number | null) => void
}

interface WallTileProps {
  slot: RotundaSlot
  geometry: THREE.BufferGeometry
  wallMaterial: THREE.MeshStandardMaterial
  heroGeometry: THREE.PlaneGeometry
  heroMaterial: THREE.MeshStandardMaterial | null
  isActive: boolean
  onSelect: (index: number) => void
}

function WallTile({
  slot,
  geometry,
  wallMaterial,
  heroGeometry,
  heroMaterial,
  isActive,
  onSelect,
}: WallTileProps) {
  const groupRef = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)

  const { x, z, rotationY } = useMemo(
    () => getColumnTransform(slot.col, ROTUNDA_CONFIG.COLS, ROTUNDA_CONFIG.RADIUS),
    [slot.col],
  )

  const baseY = useMemo(
    () =>
      ROTUNDA_CONFIG.BASE_Y +
      slot.row * (ROTUNDA_CONFIG.TILE_H + ROTUNDA_CONFIG.ROW_GAP),
    [slot.row],
  )

  // Local inward direction from cylinder wall toward center is local +Z.
  const dirX = useMemo(() => Math.sin(rotationY), [rotationY])
  const dirZ = useMemo(() => Math.cos(rotationY), [rotationY])

  useFrame((_, delta) => {
    const group = groupRef.current
    if (!group) return

    const pull = isActive ? ROTUNDA_CONFIG.PULL_OFFSET : 0
    const targetX = x + dirX * pull
    const targetZ = z + dirZ * pull
    const targetY = isActive ? THREE.MathUtils.clamp(baseY, 2.4, 4.2) : baseY
    const targetScale = isActive
      ? ROTUNDA_CONFIG.ACTIVE_SCALE
      : hovered
        ? 1.04
        : 1

    const smooth = 1 - Math.exp(-8 * Math.min(delta, 0.05))
    group.position.x = THREE.MathUtils.lerp(group.position.x, targetX, smooth)
    group.position.y = THREE.MathUtils.lerp(group.position.y, targetY, smooth)
    group.position.z = THREE.MathUtils.lerp(group.position.z, targetZ, smooth)

    const nextScale = THREE.MathUtils.lerp(group.scale.x, targetScale, smooth)
    group.scale.setScalar(nextScale)
  })

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    onSelect(slot.index)
  }

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    setHovered(true)
    document.body.style.cursor = 'pointer'
  }

  const handlePointerOut = () => {
    setHovered(false)
    document.body.style.cursor = 'auto'
  }

  const useHeroTier = isActive && heroMaterial !== null

  return (
    <group
      ref={groupRef}
      position={[x, baseY, z]}
      rotation={[0, rotationY, 0]}
    >
      <mesh
        geometry={useHeroTier ? heroGeometry : geometry}
        material={useHeroTier ? heroMaterial : wallMaterial}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      />
    </group>
  )
}

export function ScreenWall({ activeSlotIndex, onSelectSlot }: ScreenWallProps) {
  const baseGeometry = useMemo(
    () =>
      createCurvedTile(
        ROTUNDA_CONFIG.TILE_W,
        ROTUNDA_CONFIG.TILE_H,
        ROTUNDA_CONFIG.RADIUS,
        12,
      ),
    [],
  )

  const atlasTextures = useMemo(() => buildWallTextureAtlases(), [])

  // Per-(atlas, row) materials sharing the 3 texture atlases so each of the 10
  // horizontal layers radiates its own distinct spectrum emissive tint.
  const layerMaterials = useMemo(() => {
    const white = new THREE.Color('#ffffff')
    return atlasTextures.map((texture) =>
      ROW_COLORS.map((rowHex) => {
        const emissiveTint = new THREE.Color(rowHex).lerp(white, 0.45)
        return new THREE.MeshStandardMaterial({
          map: texture,
          emissiveMap: texture,
          emissive: emissiveTint,
          emissiveIntensity: 0.94,
          roughness: 0.28,
          metalness: 0.1,
        })
      }),
    )
  }, [atlasTextures])

  const tileGeometries = useMemo(
    () =>
      ROTUNDA_SLOTS.map((slot) =>
        createAtlasTileGeometry(
          baseGeometry,
          slot.uvOffset[0],
          slot.uvOffset[1],
          slot.uvScale,
        ),
      ),
    [baseGeometry],
  )

  // Hero Tier: a single high-resolution texture/material allocated only for the active lifted tile.
  const heroResource = useMemo(() => {
    if (activeSlotIndex === null) return null
    const slot = ROTUNDA_SLOTS[activeSlotIndex]
    const texture = buildHeroScreenTexture(slot)
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      emissiveMap: texture,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 1.05,
      roughness: 0.22,
      metalness: 0.08,
    })
    return { texture, material }
  }, [activeSlotIndex])

  useEffect(() => {
    return () => {
      if (heroResource) {
        heroResource.material.dispose()
        heroResource.texture.dispose()
      }
    }
  }, [heroResource])

  const hasActive = activeSlotIndex !== null
  const dimColor = useMemo(() => new THREE.Color('#64748b'), [])
  const brightColor = useMemo(() => new THREE.Color('#ffffff'), [])

  useFrame((_, delta) => {
    const smooth = 1 - Math.exp(-8 * Math.min(delta, 0.05))
    const targetEmissive = hasActive ? 0.24 : 0.94
    const targetColor = hasActive ? dimColor : brightColor

    for (const rowMaterials of layerMaterials) {
      for (const mat of rowMaterials) {
        mat.emissiveIntensity = THREE.MathUtils.lerp(
          mat.emissiveIntensity,
          targetEmissive,
          smooth,
        )
        mat.color.lerp(targetColor, smooth)
      }
    }
  })

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto'
      for (const geom of tileGeometries) {
        geom.dispose()
      }
      baseGeometry.dispose()
      for (const rowMaterials of layerMaterials) {
        for (const mat of rowMaterials) {
          mat.dispose()
        }
      }
      for (const tex of atlasTextures) {
        tex.dispose()
      }
    }
  }, [layerMaterials, atlasTextures, baseGeometry, tileGeometries])

  return (
    <group>
      {ROTUNDA_SLOTS.map((slot) => (
        <WallTile
          key={slot.index}
          slot={slot}
          geometry={tileGeometries[slot.index]}
          wallMaterial={layerMaterials[slot.atlasIndex][slot.row]}
          heroGeometry={baseGeometry}
          heroMaterial={heroResource ? heroResource.material : null}
          isActive={activeSlotIndex === slot.index}
          onSelect={(idx) => onSelectSlot(activeSlotIndex === idx ? null : idx)}
        />
      ))}
    </group>
  )
}
