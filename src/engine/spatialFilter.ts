import { clampByte, createBuffer } from './mathUtils'
import type { BorderMode, KernelMatrix, PixelBuffer } from './types'

export type KernelSize = 3 | 5 | 7
export type HighPassVariant = 'laplacian-4' | 'laplacian-8' | 'unsharp-boost'

export type KernelSpec =
  | { type: 'gaussian'; size: KernelSize; sigma: number }
  | { type: 'mean'; size: KernelSize }
  | { type: 'box'; size: KernelSize }
  | { type: 'laplacian-4' }
  | { type: 'laplacian-8' }
  | { type: 'unsharp-boost'; strength: number }

export function createKernel(weights: number[][]): KernelMatrix {
  const size = weights.length
  if (size === 0) {
    throw new Error('Kernel tidak boleh kosong')
  }
  let weightSum = 0
  const copy: number[][] = []
  for (const row of weights) {
    if (row.length !== size) {
      throw new Error('Matriks kernel harus berbentuk persegi')
    }
    for (const value of row) weightSum += value
    copy.push([...row])
  }
  return { size, weights: copy, weightSum }
}

function gaussianWeights(size: number, sigma: number): number[][] {
  const safeSigma = Number.isFinite(sigma) && sigma > 0 ? sigma : 1
  const half = Math.floor(size / 2)
  const weights: number[][] = []
  let sum = 0
  for (let y = 0; y < size; y++) {
    const row: number[] = []
    for (let x = 0; x < size; x++) {
      const offsetX = x - half
      const offsetY = y - half
      const weight = Math.exp(
        -(offsetX * offsetX + offsetY * offsetY) / (2 * safeSigma * safeSigma),
      )
      row.push(weight)
      sum += weight
    }
    weights.push(row)
  }
  for (const row of weights) {
    for (let i = 0; i < size; i++) row[i] /= sum
  }
  return weights
}

function uniformWeights(size: number): number[][] {
  const weight = 1 / (size * size)
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => weight),
  )
}

export function buildKernel(spec: KernelSpec): KernelMatrix {
  if (spec.type === 'gaussian') {
    return createKernel(gaussianWeights(spec.size, spec.sigma))
  }
  if (spec.type === 'mean' || spec.type === 'box') {
    return createKernel(uniformWeights(spec.size))
  }
  if (spec.type === 'laplacian-4') {
    return createKernel([
      [0, -1, 0],
      [-1, 5, -1],
      [0, -1, 0],
    ])
  }
  if (spec.type === 'laplacian-8') {
    return createKernel([
      [-1, -1, -1],
      [-1, 9, -1],
      [-1, -1, -1],
    ])
  }
  const base = gaussianWeights(3, 1)
  const weights = base.map((row) => row.map((value) => -spec.strength * value))
  weights[1][1] += 1 + spec.strength
  return createKernel(weights)
}

export function convolve2D(
  buffer: PixelBuffer,
  kernel: KernelMatrix,
  borderMode: BorderMode = 'clamp',
): PixelBuffer {
  const { width, height, data } = buffer
  const { weights, size } = kernel
  const half = Math.floor(size / 2)
  const out = createBuffer(width, height, 0)
  const dest = out.data

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sumR = 0
      let sumG = 0
      let sumB = 0
      for (let ky = 0; ky < size; ky++) {
        const sy = y + ky - half
        for (let kx = 0; kx < size; kx++) {
          const sx = x + kx - half
          const weight = weights[ky][kx]
          if (weight === 0) continue
          const inside = sx >= 0 && sx < width && sy >= 0 && sy < height
          if (!inside && borderMode === 'zero') continue
          const sampleX = inside ? sx : Math.min(width - 1, Math.max(0, sx))
          const sampleY = inside ? sy : Math.min(height - 1, Math.max(0, sy))
          const si = (sampleY * width + sampleX) * 4
          sumR += data[si] * weight
          sumG += data[si + 1] * weight
          sumB += data[si + 2] * weight
        }
      }
      const di = (y * width + x) * 4
      dest[di] = clampByte(sumR)
      dest[di + 1] = clampByte(sumG)
      dest[di + 2] = clampByte(sumB)
      dest[di + 3] = data[di + 3]
    }
  }
  return out
}

export interface GaussianFilterOptions {
  size?: KernelSize
  sigma?: number
  borderMode?: BorderMode
}

export function gaussianFilter(
  source: PixelBuffer,
  options: GaussianFilterOptions = {},
): PixelBuffer {
  const { size = 3, sigma = 1, borderMode = 'clamp' } = options
  return convolve2D(source, buildKernel({ type: 'gaussian', size, sigma }), borderMode)
}

export interface LowPassFilterOptions {
  size?: KernelSize
  borderMode?: BorderMode
}

export function meanFilter(
  source: PixelBuffer,
  options: LowPassFilterOptions = {},
): PixelBuffer {
  const { size = 3, borderMode = 'clamp' } = options
  return convolve2D(source, buildKernel({ type: 'mean', size }), borderMode)
}

export function boxFilter(
  source: PixelBuffer,
  options: LowPassFilterOptions = {},
): PixelBuffer {
  const { size = 3, borderMode = 'clamp' } = options
  return convolve2D(source, buildKernel({ type: 'box', size }), borderMode)
}

export interface HighPassOptions {
  variant?: HighPassVariant
  strength?: number
  borderMode?: BorderMode
}

export function highPassSharpening(
  source: PixelBuffer,
  options: HighPassOptions = {},
): PixelBuffer {
  const { variant = 'laplacian-4', strength = 1, borderMode = 'clamp' } = options
  let kernel: KernelMatrix
  if (variant === 'laplacian-4') {
    kernel = buildKernel({ type: 'laplacian-4' })
  } else if (variant === 'laplacian-8') {
    kernel = buildKernel({ type: 'laplacian-8' })
  } else {
    kernel = buildKernel({ type: 'unsharp-boost', strength })
  }
  return convolve2D(source, kernel, borderMode)
}
