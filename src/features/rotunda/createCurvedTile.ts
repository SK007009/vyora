import * as THREE from 'three'
import { ROTUNDA_CONFIG } from './rotundaData'

/**
 * Builds a concave PlaneGeometry bent inward around the Y axis so text and UI
 * previews placed inside a cylindrical wall render left-to-right without UV mirroring.
 */
export function createCurvedTile(
  width: number = ROTUNDA_CONFIG.TILE_W,
  height: number = ROTUNDA_CONFIG.TILE_H,
  radius: number = ROTUNDA_CONFIG.RADIUS,
  widthSegments: number = 12,
): THREE.PlaneGeometry {
  const geometry = new THREE.PlaneGeometry(width, height, widthSegments, 1)
  const positions = geometry.attributes.position

  for (let i = 0; i < positions.count; i += 1) {
    const flatX = positions.getX(i)
    const angle = flatX / radius
    const curvedX = radius * Math.sin(angle)
    const curvedZ = radius - radius * Math.cos(angle)
    positions.setX(i, curvedX)
    positions.setZ(i, curvedZ)
  }

  positions.needsUpdate = true
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()

  return geometry
}

export const createCurvedTileGeometry = createCurvedTile

/**
 * Creates a lightweight BufferGeometry sharing vertex positions, normals, and indices
 * from a base curved tile while remapping its UVs to a specific atlas cell.
 */
export function createAtlasTileGeometry(
  baseGeometry: THREE.PlaneGeometry,
  uOffset: number,
  vOffset: number,
  uvScale: number,
): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', baseGeometry.attributes.position)
  geometry.setAttribute('normal', baseGeometry.attributes.normal)
  if (baseGeometry.index) {
    geometry.setIndex(baseGeometry.index)
  }

  const baseUv = baseGeometry.attributes.uv
  const uvArray = new Float32Array(baseUv.count * 2)
  for (let i = 0; i < baseUv.count; i += 1) {
    uvArray[i * 2] = uOffset + baseUv.getX(i) * uvScale
    uvArray[i * 2 + 1] = vOffset + baseUv.getY(i) * uvScale
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uvArray, 2))
  if (baseGeometry.boundingSphere) {
    geometry.boundingSphere = baseGeometry.boundingSphere.clone()
  }

  return geometry
}

/**
 * Computes the shortest signed angular delta in [-PI, PI] from current to target radians.
 */
export function shortestAngleDelta(current: number, target: number): number {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current))
}

/**
 * Returns the column placement angle (phi) and inward-facing rotation around Y.
 */
export function getColumnTransform(
  col: number,
  cols: number = ROTUNDA_CONFIG.COLS,
  radius: number = ROTUNDA_CONFIG.RADIUS,
): { x: number; z: number; rotationY: number; phi: number } {
  const phi = (col / cols) * Math.PI * 2
  return {
    phi,
    x: radius * Math.sin(phi),
    z: -radius * Math.cos(phi),
    rotationY: -phi,
  }
}
