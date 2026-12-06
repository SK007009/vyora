import * as THREE from 'three'
import { ROTUNDA_CONFIG, ROTUNDA_SLOTS, type RotundaSlot } from './rotundaData'

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function drawSlotContent(
  ctx: CanvasRenderingContext2D,
  slot: RotundaSlot,
  x: number,
  y: number,
  w: number,
  h: number,
  highRes: boolean,
) {
  const pad = w * 0.045
  const innerX = x + pad
  const innerY = y + pad
  const innerW = w - pad * 2
  const innerH = h - pad * 2

  // Luminous backdrop tinted with the row's spectrum color
  ctx.fillStyle = '#0E162B'
  ctx.fillRect(x, y, w, h)
  const bgGrad = ctx.createLinearGradient(x, y, x + w, y + h)
  bgGrad.addColorStop(0, hexToRgba(slot.accentHex, 0.28))
  bgGrad.addColorStop(0.5, hexToRgba(slot.accentHex, 0.08))
  bgGrad.addColorStop(1, hexToRgba(slot.accentHex, 0.24))
  ctx.fillStyle = bgGrad
  ctx.fillRect(x, y, w, h)

  // Lighter, crisp readable card surface with vivid border glow
  ctx.save()
  drawRoundedRect(ctx, innerX, innerY, innerW, innerH, w * 0.04)
  ctx.fillStyle = '#162140'
  ctx.shadowColor = slot.accentHex
  ctx.shadowBlur = highRes ? 22 : 10
  ctx.fill()
  ctx.restore()

  drawRoundedRect(ctx, innerX, innerY, innerW, innerH, w * 0.04)
  ctx.lineWidth = highRes ? 4 : 3
  ctx.strokeStyle = slot.accentHex
  ctx.stroke()

  // Colored header strip inside screen mockup
  const headerH = innerH * 0.19
  drawRoundedRect(ctx, innerX + 6, innerY + 6, innerW - 12, headerH, w * 0.024)
  ctx.fillStyle = hexToRgba(slot.accentHex, 0.25)
  ctx.fill()

  // Glowing accent pill dot
  ctx.fillStyle = slot.accentHex
  ctx.beginPath()
  ctx.arc(innerX + w * 0.075, innerY + 6 + headerH / 2, w * 0.022, 0, Math.PI * 2)
  ctx.fill()

  // Category tag
  ctx.fillStyle = '#E2E8F0'
  ctx.font = `700 ${Math.round(w * 0.036)}px system-ui, -apple-system, sans-serif`
  ctx.textBaseline = 'middle'
  ctx.fillText(slot.category.toUpperCase(), innerX + w * 0.115, innerY + 6 + headerH / 2)

  // Title
  ctx.fillStyle = '#F8FAFC'
  ctx.font = `700 ${Math.round(w * 0.058)}px system-ui, -apple-system, sans-serif`
  ctx.textBaseline = 'top'
  ctx.fillText(
    slot.title.slice(0, highRes ? 42 : 22),
    innerX + w * 0.045,
    innerY + headerH + h * 0.065,
  )

  // Variant visualization body using the row's vivid accent color
  const bodyY = innerY + headerH + h * 0.21
  const bodyH = innerH * 0.46
  const bodyX = innerX + w * 0.045
  const bodyW = innerW - w * 0.09

  if (slot.variant === 'agenda' || slot.variant === 'timeline') {
    for (let r = 0; r < 4; r += 1) {
      const rowY = bodyY + r * (bodyH / 4)
      ctx.fillStyle = '#2B3A66'
      ctx.fillRect(bodyX, rowY, bodyW, 1.5)
      if (r === 1 || r === 2) {
        const blockX = bodyX + (r === 1 ? bodyW * 0.06 : bodyW * 0.34)
        const blockW = bodyW * (r === 1 ? 0.58 : 0.48)
        drawRoundedRect(ctx, blockX, rowY + 3, blockW, bodyH / 4 - 6, 6)
        ctx.fillStyle = hexToRgba(slot.accentHex, r === 1 ? 0.42 : 0.28)
        ctx.fill()
        ctx.strokeStyle = slot.accentHex
        ctx.lineWidth = highRes ? 2.5 : 1.5
        ctx.stroke()
      }
    }
    const lineY = bodyY + bodyH * 0.52
    ctx.strokeStyle = '#F8FAFC'
    ctx.lineWidth = highRes ? 2.5 : 1.5
    ctx.beginPath()
    ctx.moveTo(bodyX, lineY)
    ctx.lineTo(bodyX + bodyW, lineY)
    ctx.stroke()
  } else if (slot.variant === 'habits') {
    const cols = 7
    const gap = bodyW * 0.025
    const cellW = (bodyW - gap * (cols - 1)) / cols
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const cx = bodyX + col * (cellW + gap)
        const cy = bodyY + row * (bodyH * 0.48)
        const active = (col + row + slot.col) % 5 !== 0
        drawRoundedRect(ctx, cx, cy, cellW, bodyH * 0.36, 6)
        ctx.fillStyle = active ? hexToRgba(slot.accentHex, 0.45) : '#1E2C52'
        ctx.fill()
        ctx.strokeStyle = active ? slot.accentHex : '#36497A'
        ctx.lineWidth = highRes ? 2 : 1.2
        ctx.stroke()
      }
    }
  } else {
    const cardW = (bodyW - w * 0.03) / 2
    for (let c = 0; c < 2; c += 1) {
      const cx = bodyX + c * (cardW + w * 0.03)
      drawRoundedRect(ctx, cx, bodyY, cardW, bodyH, 8)
      ctx.fillStyle = '#1E2B52'
      ctx.fill()
      ctx.strokeStyle = hexToRgba(slot.accentHex, c === 0 ? 0.75 : 0.4)
      ctx.lineWidth = highRes ? 2 : 1.2
      ctx.stroke()

      ctx.fillStyle = slot.accentHex
      ctx.fillRect(cx + 10, bodyY + 12, cardW * 0.55, highRes ? 8 : 6)
      ctx.fillStyle = '#CBD5E1'
      ctx.fillRect(cx + 10, bodyY + 28, cardW * 0.74, highRes ? 6 : 4)
      ctx.fillRect(cx + 10, bodyY + 42, cardW * 0.58, highRes ? 6 : 4)
    }
  }

  // Bottom metric badge
  ctx.fillStyle = slot.accentHex
  ctx.font = `700 ${Math.round(w * 0.042)}px system-ui, -apple-system, sans-serif`
  ctx.textBaseline = 'bottom'
  ctx.fillText(slot.metric, innerX + w * 0.045, innerY + innerH - h * 0.04)

  if (highRes) {
    ctx.fillStyle = '#CBD5E1'
    ctx.font = `400 ${Math.round(w * 0.026)}px system-ui, -apple-system, sans-serif`
    ctx.fillText(
      slot.subtitle.slice(0, 74),
      innerX + w * 0.045,
      innerY + innerH - h * 0.12,
    )
  }
}

/**
 * Generates 3 packed 2048x2048 CanvasTexture atlases for all 180 wall slots.
 */
export function buildWallTextureAtlases(): THREE.CanvasTexture[] {
  const { ATLAS_COUNT, ATLAS_GRID, ATLAS_SIZE } = ROTUNDA_CONFIG
  const cellSize = ATLAS_SIZE / ATLAS_GRID
  const canvases: HTMLCanvasElement[] = []
  const contexts: CanvasRenderingContext2D[] = []

  for (let a = 0; a < ATLAS_COUNT; a += 1) {
    const canvas = document.createElement('canvas')
    canvas.width = ATLAS_SIZE
    canvas.height = ATLAS_SIZE
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Could not initialize 2D context for rotunda texture atlas')
    }
    ctx.fillStyle = '#0E162B'
    ctx.fillRect(0, 0, ATLAS_SIZE, ATLAS_SIZE)
    canvases.push(canvas)
    contexts.push(ctx)
  }

  const cellsPerAtlas = ATLAS_GRID * ATLAS_GRID
  for (const slot of ROTUNDA_SLOTS) {
    const cellInAtlas = slot.index % cellsPerAtlas
    const cellCol = cellInAtlas % ATLAS_GRID
    const cellRow = Math.floor(cellInAtlas / ATLAS_GRID)
    const ctx = contexts[slot.atlasIndex]
    drawSlotContent(
      ctx,
      slot,
      cellCol * cellSize,
      cellRow * cellSize,
      cellSize,
      cellSize,
      false,
    )
  }

  return canvases.map((canvas) => {
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    texture.needsUpdate = true
    return texture
  })
}

/**
 * Generates a dedicated high-resolution texture ONLY for the single lifted Hero screen.
 */
export function buildHeroScreenTexture(slot: RotundaSlot): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Could not initialize 2D context for hero screen texture')
  }
  drawSlotContent(ctx, slot, 0, 0, canvas.width, canvas.height, true)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  texture.needsUpdate = true
  return texture
}

/**
 * Generates an illuminated radial stage glow texture for the circular rotunda floor.
 */
export function buildFloorGlowTexture(
  palette: 'spectrum' | 'amber',
): THREE.CanvasTexture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Could not initialize 2D context for floor glow texture')
  }

  const center = size / 2
  const grad = ctx.createRadialGradient(center, center, 10, center, center, center)
  if (palette === 'amber') {
    grad.addColorStop(0, 'rgba(255, 207, 150, 0.58)')
    grad.addColorStop(0.35, 'rgba(245, 201, 139, 0.25)')
    grad.addColorStop(0.75, 'rgba(42, 33, 23, 0.12)')
    grad.addColorStop(1, 'rgba(13, 10, 7, 0.0)')
  } else {
    grad.addColorStop(0, 'rgba(6, 182, 212, 0.55)')
    grad.addColorStop(0.28, 'rgba(139, 92, 246, 0.34)')
    grad.addColorStop(0.65, 'rgba(16, 185, 129, 0.16)')
    grad.addColorStop(1, 'rgba(11, 17, 36, 0.0)')
  }

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}
