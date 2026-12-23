import { clampByte, createBuffer } from './mathUtils'
import type { PixelBuffer } from './types'

export type TestImagePresetId =
  | 'low-contrast'
  | 'noisy'
  | 'edges-texture'
  | 'geometric-mask'

export interface TestImagePreset {
  id: TestImagePresetId
  label: string
  description: string
}

export const TEST_IMAGE_WIDTH = 640
export const TEST_IMAGE_HEIGHT = 480

export const TEST_IMAGE_PRESETS: ReadonlyArray<TestImagePreset> = [
  {
    id: 'low-contrast',
    label: 'Kontras Rendah',
    description: 'Rentang intensitas sempit 85–165 untuk uji Histogram Stretching',
  },
  {
    id: 'noisy',
    label: 'Citra Ber-Noise',
    description:
      'Bentuk geometris dengan derau deterministik untuk uji Low-Pass Filter',
  },
  {
    id: 'edges-texture',
    label: 'Pola Tepi & Tekstur',
    description:
      'Garis tajam, gradien, dan bidang warna RGB untuk uji High-Pass, Konversi Warna, dan Geometri',
  },
  {
    id: 'geometric-mask',
    label: 'Mask Geometris',
    description:
      'Mask bentuk geometris hitam-putih untuk Operasi Aritmetika & Logika',
  },
]

export const DEFAULT_TEST_IMAGE_PRESET_ID: TestImagePresetId = 'noisy'

export function findTestImagePreset(id: string): TestImagePreset | null {
  return TEST_IMAGE_PRESETS.find((preset) => preset.id === id) ?? null
}

function writePixel(
  data: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
): void {
  const index = (y * width + x) * 4
  data[index] = clampByte(r)
  data[index + 1] = clampByte(g)
  data[index + 2] = clampByte(b)
  data[index + 3] = 255
}

function createRng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function clampLowContrast(value: number): number {
  return Math.min(165, Math.max(85, Math.round(value)))
}

function createLowContrastImage(): PixelBuffer {
  const width = TEST_IMAGE_WIDTH
  const height = TEST_IMAGE_HEIGHT
  const out = createBuffer(width, height)
  const { data } = out
  const centerX = width * 0.3
  const centerY = height * 0.5
  const radius = height * 0.23
  const rectLeft = width * 0.6
  const rectRight = width * 0.86
  const rectTop = height * 0.22
  const rectBottom = height * 0.78

  for (let y = 0; y < height; y++) {
    const vertical = Math.round((0.5 - y / (height - 1)) * 12)
    for (let x = 0; x < width; x++) {
      const base = 91 + (x / (width - 1)) * 68
      let tone = base + vertical
      const dx = x - centerX
      const dy = y - centerY
      if (dx * dx + dy * dy <= radius * radius) {
        tone = 118 - (dy / radius) * 16 + (dx / radius) * 6
      } else if (
        x >= rectLeft &&
        x <= rectRight &&
        y >= rectTop &&
        y <= rectBottom
      ) {
        const local = (x - rectLeft) / (rectRight - rectLeft)
        tone = 158 - local * 22
      } else if (x + y > width * 0.55 && x + y < width * 0.95) {
        tone += (x + y) % 44 < 22 ? 7 : -7
      }
      const r = clampLowContrast(tone + 5)
      const g = clampLowContrast(tone)
      const b = clampLowContrast(tone - 5)
      writePixel(data, width, x, y, r, g, b)
    }
  }
  return out
}

function createNoisyImage(): PixelBuffer {
  const width = TEST_IMAGE_WIDTH
  const height = TEST_IMAGE_HEIGHT
  const out = createBuffer(width, height)
  const { data } = out
  const circleX = width * 0.29
  const circleY = height * 0.42
  const circleRadius = height * 0.21
  const boxLeft = width * 0.56
  const boxRight = width * 0.89
  const boxTop = height * 0.18
  const boxBottom = height * 0.5

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 26 + Math.round((y / height) * 18)
      let g = 30 + Math.round((y / height) * 20)
      let b = 42 + Math.round((x / width) * 22)

      const dx = x - circleX
      const dy = y - circleY
      if (dx * dx + dy * dy <= circleRadius * circleRadius) {
        r = 232
        g = 192
        b = 88
      } else if (
        x >= boxLeft &&
        x <= boxRight &&
        y >= boxTop &&
        y <= boxBottom
      ) {
        r = 62
        g = 158
        b = 218
        if (y > boxTop + (boxBottom - boxTop) * 0.58) {
          r = 46
          g = 118
          b = 168
        }
      }

      const band = x + y - width * 0.42
      if (band > -14 && band < 14 && y > height * 0.62) {
        r = 214
        g = 216
        b = 224
      }

      if (
        x > width * 0.64 &&
        x < width * 0.76 &&
        y > height * 0.62 &&
        y < height * 0.82
      ) {
        r = 44
        g = 46
        b = 54
      }

      writePixel(data, width, x, y, r, g, b)
    }
  }

  const rng = createRng(0x5eed1234)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4
      const roll = rng()
      if (roll < 0.024) {
        data[index] = 0
        data[index + 1] = 0
        data[index + 2] = 0
        continue
      }
      if (roll < 0.048) {
        data[index] = 255
        data[index + 1] = 255
        data[index + 2] = 255
        continue
      }
      const luminanceNoise = Math.round((rng() - 0.5) * 64)
      const chromaR = Math.round((rng() - 0.5) * 12)
      const chromaB = Math.round((rng() - 0.5) * 12)
      data[index] = clampByte(data[index] + luminanceNoise + chromaR)
      data[index + 1] = clampByte(data[index + 1] + luminanceNoise)
      data[index + 2] = clampByte(data[index + 2] + luminanceNoise + chromaB)
    }
  }
  return out
}

function pointInTriangle(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
): boolean {
  const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by)
  const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy)
  const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay)
  const hasNegative = d1 < 0 || d2 < 0 || d3 < 0
  const hasPositive = d1 > 0 || d2 > 0 || d3 > 0
  return !(hasNegative && hasPositive)
}

function createEdgesTextureImage(): PixelBuffer {
  const width = TEST_IMAGE_WIDTH
  const height = TEST_IMAGE_HEIGHT
  const midX = Math.floor(width / 2)
  const midY = Math.floor(height / 2)
  const out = createBuffer(width, height)
  const { data } = out

  const circleX = 96
  const circleY = 118
  const circleRadius = 58
  const squareLeft = 182
  const squareRight = 286
  const squareTop = 26
  const squareBottom = 110
  const triAx = 176
  const triAy = 212
  const triBx = 304
  const triBy = 212
  const triCx = 240
  const triCy = 116

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 20
      let g = 22
      let b = 28

      if (x < midX && y < midY) {
        const cell = (Math.floor(x / 24) + Math.floor(y / 24)) % 2 === 0
        const value = cell ? 240 : 24
        r = value
        g = value
        b = value
      } else if (x >= midX && y < midY) {
        const t = Math.round(((x - midX) / (midX - 1)) * 255)
        r = t
        g = t
        b = t
        if (x % 48 < 3) {
          r = 0
          g = 0
          b = 0
        }
      } else if (x < midX && y >= midY) {
        const localY = y - midY
        let value = 126
        if (x % 40 < 4) value = 8
        const diagonal = Math.abs(localY - x * 0.55 - 8)
        if (diagonal < 3) value = 246
        const horizontal = localY - 200
        if (horizontal > 0 && horizontal < 5) value = 236
        r = value
        g = value
        b = value
      } else {
        const localX = x - midX
        const localY = y - midY
        r = 28
        g = 30
        b = 40
        const dx = localX - circleX
        const dy = localY - circleY
        if (dx * dx + dy * dy <= circleRadius * circleRadius) {
          r = 232
          g = 56
          b = 48
        } else if (
          localX >= squareLeft &&
          localX <= squareRight &&
          localY >= squareTop &&
          localY <= squareBottom
        ) {
          r = 62
          g = 202
          b = 92
        } else if (
          pointInTriangle(
            localX,
            localY,
            triAx,
            triAy,
            triBx,
            triBy,
            triCx,
            triCy,
          )
        ) {
          r = 58
          g = 122
          b = 236
        }
      }

      writePixel(data, width, x, y, r, g, b)
    }
  }
  return out
}

function createGeometricMaskImage(): PixelBuffer {
  const width = TEST_IMAGE_WIDTH
  const height = TEST_IMAGE_HEIGHT
  const out = createBuffer(width, height)
  const { data } = out
  const circleX = width * 0.24
  const circleY = height * 0.5
  const circleRadius = height * 0.16
  const squareLeft = width * 0.46
  const squareRight = width * 0.66
  const squareTop = height * 0.16
  const squareBottom = height * 0.46
  const triAx = width * 0.5
  const triAy = height * 0.86
  const triBx = width * 0.84
  const triBy = height * 0.86
  const triCx = width * 0.67
  const triCy = height * 0.52

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let value = 255
      const dx = x - circleX
      const dy = y - circleY
      if (dx * dx + dy * dy <= circleRadius * circleRadius) {
        value = 0
      } else if (
        x >= squareLeft &&
        x <= squareRight &&
        y >= squareTop &&
        y <= squareBottom
      ) {
        value = 0
      } else if (
        pointInTriangle(x, y, triAx, triAy, triBx, triBy, triCx, triCy)
      ) {
        value = 0
      }
      writePixel(data, width, x, y, value, value, value)
    }
  }
  return out
}

export function generateTestImage(id: TestImagePresetId): PixelBuffer {
  if (id === 'low-contrast') return createLowContrastImage()
  if (id === 'noisy') return createNoisyImage()
  if (id === 'edges-texture') return createEdgesTextureImage()
  if (id === 'geometric-mask') return createGeometricMaskImage()
  throw new Error(`Preset citra uji tidak dikenal: ${String(id)}`)
}
