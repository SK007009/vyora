import { describe, expect, it } from 'vitest'
import {
  createAtlasTileGeometry,
  createCurvedTile,
  getColumnTransform,
  shortestAngleDelta,
} from './createCurvedTile'

describe('createCurvedTile', () => {
  it('bends vertices concavely inward (+Z) while preserving cylinder radius', () => {
    const radius = 12
    const width = 3.85
    const geometry = createCurvedTile(width, 2.0, radius, 12)
    const positions = geometry.attributes.position

    let minZ = Infinity
    let maxZ = -Infinity
    let centerZ = NaN

    for (let i = 0; i < positions.count; i += 1) {
      const x = positions.getX(i)
      const z = positions.getZ(i)
      minZ = Math.min(minZ, z)
      maxZ = Math.max(maxZ, z)

      if (Math.abs(x) < 1e-6) {
        centerZ = z
      }

      // Every vertex must sit on the circle of radius R centered at (0, y, R)
      const distToCylinderCenter = Math.hypot(x, radius - z)
      expect(distToCylinderCenter).toBeCloseTo(radius, 5)
    }

    // Center vertex sits at z = 0; left/right edges bend forward (+Z)
    expect(centerZ).toBeCloseTo(0, 6)
    expect(minZ).toBeCloseTo(0, 6)
    expect(maxZ).toBeGreaterThan(0.14)
    geometry.dispose()
  })

  it('keeps UVs strictly non-mirrored from left (-X) to right (+X)', () => {
    const geometry = createCurvedTile(3.85, 2.0, 12, 12)
    const positions = geometry.attributes.position
    const uvs = geometry.attributes.uv

    let leftMostU = 1
    let rightMostU = 0
    let minX = Infinity
    let maxX = -Infinity

    for (let i = 0; i < positions.count; i += 1) {
      const x = positions.getX(i)
      const u = uvs.getX(i)
      if (x < minX) {
        minX = x
        leftMostU = u
      }
      if (x > maxX) {
        maxX = x
        rightMostU = u
      }
    }

    expect(leftMostU).toBeCloseTo(0, 6)
    expect(rightMostU).toBeCloseTo(1, 6)
    expect(rightMostU).toBeGreaterThan(leftMostU)
    geometry.dispose()
  })

  it('maps atlas tile UVs into the requested cell bounds without mutating base UVs', () => {
    const base = createCurvedTile(3.85, 2.0, 12, 8)
    const tile = createAtlasTileGeometry(base, 0.25, 0.5, 0.125)

    const tileUvs = tile.attributes.uv
    for (let i = 0; i < tileUvs.count; i += 1) {
      const u = tileUvs.getX(i)
      const v = tileUvs.getY(i)
      expect(u).toBeGreaterThanOrEqual(0.25 - 1e-6)
      expect(u).toBeLessThanOrEqual(0.375 + 1e-6)
      expect(v).toBeGreaterThanOrEqual(0.5 - 1e-6)
      expect(v).toBeLessThanOrEqual(0.625 + 1e-6)
    }

    // Base geometry remains [0, 1]
    expect(base.attributes.uv.getX(0)).toBeCloseTo(0, 6)

    tile.dispose()
    base.dispose()
  })
})

describe('shortestAngleDelta & getColumnTransform', () => {
  it('wraps across 0 <-> 2*PI along the shortest angular path', () => {
    const col17 = getColumnTransform(17, 18).phi
    const col0 = getColumnTransform(0, 18).phi
    const delta = shortestAngleDelta(col17, col0)

    expect(delta).toBeCloseTo((Math.PI * 2) / 18, 5)
    expect(Math.abs(delta)).toBeLessThan(Math.PI)
  })

  it('places column 0 at -Z facing inward toward +Z', () => {
    const col0 = getColumnTransform(0, 18, 12)
    expect(col0.x).toBeCloseTo(0, 6)
    expect(col0.z).toBeCloseTo(-12, 6)
    expect(col0.rotationY).toBeCloseTo(0, 6)
  })
})
