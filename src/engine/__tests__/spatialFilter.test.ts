import { describe, expect, it } from 'vitest'
import {
  boxFilter,
  buildKernel,
  convolve2D,
  createKernel,
  gaussianFilter,
  highPassSharpening,
  meanFilter,
} from '../spatialFilter'
import { bufferFromGray, grayRows } from './helpers'

describe('buildKernel', () => {
  it('membangun kernel Gaussian ternormalisasi untuk size 3, 5, 7', () => {
    for (const size of [3, 5, 7] as const) {
      const kernel = buildKernel({ type: 'gaussian', size, sigma: 1 })
      expect(kernel.size).toBe(size)
      expect(kernel.weights).toHaveLength(size)
      expect(kernel.weightSum).toBeCloseTo(1, 10)
      expect(kernel.weights[size - 1][size - 1]).toBeCloseTo(
        kernel.weights[0][0],
        12,
      )
    }
    const g3 = buildKernel({ type: 'gaussian', size: 3, sigma: 1 })
    const sum = 4 * Math.exp(-1) + 4 * Math.exp(-0.5) + 1
    expect(g3.weights[0][0]).toBeCloseTo(Math.exp(-1) / sum, 12)
    expect(g3.weights[0][1]).toBeCloseTo(Math.exp(-0.5) / sum, 12)
    expect(g3.weights[1][1]).toBeCloseTo(1 / sum, 12)
  })

  it('membangun kernel Mean/Box dengan elemen 1/k^2 dan total bobot 1', () => {
    const kernel = buildKernel({ type: 'box', size: 5 })
    expect(kernel.weightSum).toBeCloseTo(1, 10)
    for (const row of kernel.weights) {
      for (const value of row) {
        expect(value).toBeCloseTo(1 / 25, 12)
      }
    }
    expect(buildKernel({ type: 'mean', size: 3 }).weightSum).toBeCloseTo(1, 10)
  })

  it('membangun kernel High-Pass Laplacian-4, Laplacian-8, dan unsharp-boost', () => {
    const lap4 = buildKernel({ type: 'laplacian-4' })
    expect(lap4.weights).toEqual([
      [0, -1, 0],
      [-1, 5, -1],
      [0, -1, 0],
    ])
    expect(lap4.weightSum).toBe(1)
    const lap8 = buildKernel({ type: 'laplacian-8' })
    expect(lap8.weights).toEqual([
      [-1, -1, -1],
      [-1, 9, -1],
      [-1, -1, -1],
    ])
    expect(lap8.weightSum).toBe(1)
    const base = buildKernel({ type: 'gaussian', size: 3, sigma: 1 })
    const unsharp = buildKernel({ type: 'unsharp-boost', strength: 1 })
    expect(unsharp.weightSum).toBeCloseTo(1, 10)
    expect(unsharp.weights[1][1]).toBeCloseTo(2 - base.weights[1][1], 12)
    expect(unsharp.weights[0][0]).toBeCloseTo(-base.weights[0][0], 12)
    expect(unsharp.weights[0][1]).toBeCloseTo(-base.weights[0][1], 12)
  })

  it('createKernel memvalidasi bentuk persegi dan menyalin bobot', () => {
    const weights = [
      [0, 0, 0],
      [0, 1, 0],
      [0, 0, 0],
    ]
    const kernel = createKernel(weights)
    expect(kernel.weightSum).toBe(1)
    weights[1][1] = 99
    expect(kernel.weights[1][1]).toBe(1)
    expect(() => createKernel([[1, 2], [3]])).toThrow()
    expect(() => createKernel([])).toThrow()
  })
})

describe('convolve2D', () => {
  it('kernel identitas mengembalikan citra yang sama tanpa memutasi input', () => {
    const source = bufferFromGray([
      [10, 20],
      [30, 40],
    ])
    const before = Array.from(source.data)
    const result = convolve2D(
      source,
      createKernel([
        [0, 0, 0],
        [0, 1, 0],
        [0, 0, 0],
      ]),
    )
    expect(grayRows(result)).toEqual([
      [10, 20],
      [30, 40],
    ])
    expect(Array.from(source.data)).toEqual(before)
  })

  it('mode clamp mempertahankan citra konstan pada semua kernel dengan jumlah bobot 1', () => {
    const uniform = bufferFromGray(
      Array.from({ length: 4 }, () => Array<number>(4).fill(120)),
    )
    const kernels = [
      buildKernel({ type: 'box', size: 3 }),
      buildKernel({ type: 'mean', size: 3 }),
      buildKernel({ type: 'gaussian', size: 3, sigma: 1 }),
      buildKernel({ type: 'gaussian', size: 5, sigma: 2 }),
      buildKernel({ type: 'laplacian-4' }),
      buildKernel({ type: 'laplacian-8' }),
      buildKernel({ type: 'unsharp-boost', strength: 1 }),
    ]
    for (const kernel of kernels) {
      const result = convolve2D(uniform, kernel, 'clamp')
      expect(grayRows(result).flat().every((value) => value === 120)).toBe(true)
    }
  })

  it('mode zero-padding menghitung piksel tepi dengan kontribusi nol', () => {
    const uniform = bufferFromGray([
      [120, 120, 120],
      [120, 120, 120],
      [120, 120, 120],
    ])
    const result = grayRows(
      convolve2D(uniform, buildKernel({ type: 'box', size: 3 }), 'zero'),
    )
    expect(result[0][0]).toBe(53)
    expect(result[0][1]).toBe(80)
    expect(result[1][1]).toBe(120)
  })

  it('High-Pass Laplacian-4 menonjolkan pusat terang dan mempertahankan alpha', () => {
    const source = bufferFromGray([
      [0, 0, 0],
      [0, 100, 0],
      [0, 0, 0],
    ])
    const result = convolve2D(source, buildKernel({ type: 'laplacian-4' }))
    expect(grayRows(result)[1][1]).toBe(255)
    expect(grayRows(result)[1][0]).toBe(0)
    expect(result.data[3]).toBe(255)
  })
})

describe('filter Low-Pass', () => {
  const uniform = bufferFromGray([
    [120, 120, 120],
    [120, 120, 120],
    [120, 120, 120],
  ])

  it('gaussianFilter mempertahankan citra seragam untuk size 3, 5, 7', () => {
    for (const size of [3, 5, 7] as const) {
      const result = gaussianFilter(uniform, { size, sigma: 1.5 })
      expect(result.width).toBe(3)
      expect(grayRows(result).flat().every((value) => value === 120)).toBe(true)
    }
  })

  it('meanFilter dan boxFilter identik dan mempertahankan citra seragam', () => {
    const mean = meanFilter(uniform, { size: 5 })
    const box = boxFilter(uniform, { size: 5 })
    expect(grayRows(mean).flat().every((value) => value === 120)).toBe(true)
    expect(grayRows(box)).toEqual(grayRows(mean))
  })

  it('filter smoothing menurunkan kontras derau lokal', () => {
    const noisy = bufferFromGray([
      [0, 255, 0],
      [255, 0, 255],
      [0, 255, 0],
    ])
    const smoothed = meanFilter(noisy, { size: 3 })
    const center = grayRows(smoothed)[1][1]
    expect(center).toBe(113)
  })
})

describe('highPassSharpening', () => {
  const uniform = bufferFromGray([
    [120, 120, 120],
    [120, 120, 120],
    [120, 120, 120],
  ])

  it('varian laplacian-4, laplacian-8, dan unsharp-boost mempertahankan citra seragam', () => {
    for (const variant of ['laplacian-4', 'laplacian-8', 'unsharp-boost'] as const) {
      const result = highPassSharpening(uniform, { variant, strength: 1 })
      expect(grayRows(result).flat().every((value) => value === 120)).toBe(true)
    }
  })

  it('unsharp-boost dengan strength 0 bertindak sebagai identitas', () => {
    const source = bufferFromGray([
      [10, 20],
      [30, 40],
    ])
    const result = highPassSharpening(source, {
      variant: 'unsharp-boost',
      strength: 0,
    })
    expect(grayRows(result)).toEqual([
      [10, 20],
      [30, 40],
    ])
  })

  it('unsharp-boost meningkatkan ketajaman tepi', () => {
    const source = bufferFromGray([
      [100, 100, 100],
      [100, 200, 100],
      [100, 100, 100],
    ])
    const result = grayRows(
      highPassSharpening(source, {
        variant: 'unsharp-boost',
        strength: 1,
        borderMode: 'clamp',
      }),
    )
    expect(result[1][1]).toBe(255)
    expect(result[1][0]).toBeLessThan(100)
  })
})
