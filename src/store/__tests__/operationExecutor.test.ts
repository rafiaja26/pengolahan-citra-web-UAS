import { describe, expect, it } from 'vitest'
import { MODULE_GROUPS } from '../../data/operations'
import { createBuffer } from '../../engine/mathUtils'
import type { PixelBuffer } from '../../engine/types'
import {
  DEFAULT_PARAMS_BY_OPERATION,
  defaultParamsFor,
  executeOperation,
  isSpatialFilterOperation,
  kernelForOperation,
  operationUsesSecondary,
} from '../operationExecutor'

function makePattern(width: number, height: number, offset = 0): PixelBuffer {
  const buffer = createBuffer(width, height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      buffer.data[i] = (x * 13 + y * 7 + offset) % 256
      buffer.data[i + 1] = (x * 5 + y * 17 + 40 + offset) % 256
      buffer.data[i + 2] = (x * 11 + y * 3 + 90 + offset) % 256
      buffer.data[i + 3] = 255
    }
  }
  return buffer
}

const ALL_OPERATION_IDS = MODULE_GROUPS.flatMap((group) =>
  group.items.map((item) => item.id),
)

describe('operationExecutor', () => {
  it('menyediakan parameter default untuk seluruh operasi terdaftar', () => {
    expect(ALL_OPERATION_IDS).toHaveLength(19)
    for (const id of ALL_OPERATION_IDS) {
      expect(DEFAULT_PARAMS_BY_OPERATION[id]).toBeDefined()
      expect(Object.keys(defaultParamsFor(id)).length).toBe(
        Object.keys(DEFAULT_PARAMS_BY_OPERATION[id]).length,
      )
    }
  })

  it('mengembalikan salinan parameter default yang tidak berbagi referensi', () => {
    const first = defaultParamsFor('gaussian')
    first.size = 5
    const second = defaultParamsFor('gaussian')
    expect(second.size).toBe(3)
    expect(defaultParamsFor('operasi-tidak-dikenal')).toEqual({})
  })

  it('mengeksekusi seluruh operasi dengan parameter default tanpa memutasi input', () => {
    const source = makePattern(20, 16)
    const secondary = makePattern(14, 10, 70)
    const sourceSnapshot = Array.from(source.data)
    const secondarySnapshot = Array.from(secondary.data)

    for (const id of ALL_OPERATION_IDS) {
      const params = defaultParamsFor(id)
      const result = executeOperation(source, secondary, id, params)
      expect(result.width).toBeGreaterThan(0)
      expect(result.height).toBeGreaterThan(0)
      expect(result.data).toHaveLength(result.width * result.height * 4)
      expect(result).not.toBe(source)

      for (let i = 0; i < result.data.length; i++) {
        expect(Number.isInteger(result.data[i])).toBe(true)
      }
    }

    expect(Array.from(source.data)).toEqual(sourceSnapshot)
    expect(Array.from(secondary.data)).toEqual(secondarySnapshot)
  })

  it('menentukan kebutuhan Citra B berdasarkan operasi dan parameter', () => {
    expect(operationUsesSecondary('arithmetic', { operandType: 'image' })).toBe(true)
    expect(operationUsesSecondary('arithmetic', { operandType: 'scalar' })).toBe(false)
    expect(operationUsesSecondary('logic', { op: 'and' })).toBe(true)
    expect(operationUsesSecondary('logic', { op: 'not' })).toBe(false)
    expect(operationUsesSecondary('histogram-matching', {})).toBe(true)
    expect(operationUsesSecondary('gaussian', {})).toBe(false)
    expect(operationUsesSecondary('translate', {})).toBe(false)
  })

  it('operasi histogram identitas mengembalikan salinan baru yang identik', () => {
    const source = makePattern(12, 8)
    const result = executeOperation(source, null, 'histogram', {})
    expect(result).not.toBe(source)
    expect(result.data).not.toBe(source.data)
    expect(Array.from(result.data)).toEqual(Array.from(source.data))
  })

  it('operasi logika NOT dapat berjalan tanpa Citra B', () => {
    const source = makePattern(12, 8)
    const result = executeOperation(source, null, 'logic', {
      op: 'not',
      mode: 'bitwise',
    })
    expect(result.data[0]).toBe(255 - source.data[0])
    expect(result.data[1]).toBe(255 - source.data[1])
    expect(result.data[2]).toBe(255 - source.data[2])
    expect(result.data[3]).toBe(255)
  })

  it('operasi tidak dikenal mengembalikan salinan citra sumber', () => {
    const source = makePattern(10, 6)
    const result = executeOperation(source, null, 'tidak-ada', {})
    expect(result).not.toBe(source)
    expect(Array.from(result.data)).toEqual(Array.from(source.data))
  })

  it('meneruskan opsi |A - B| aritmetika dan menangani citra beda ukuran', () => {
    const source = makePattern(8, 6)
    const secondary = makePattern(4, 3, 120)
    const absDiff = executeOperation(source, secondary, 'arithmetic', {
      op: 'subtract',
      operandType: 'image',
      value: 50,
      absDiff: true,
    })
    expect(absDiff.width).toBe(8)
    expect(absDiff.height).toBe(6)
    for (let i = 0; i < absDiff.data.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        expect(absDiff.data[i + c]).toBeGreaterThanOrEqual(0)
        expect(absDiff.data[i + c]).toBeLessThanOrEqual(255)
      }
    }
    const plain = executeOperation(source, secondary, 'arithmetic', {
      op: 'subtract',
      operandType: 'image',
      value: 50,
      absDiff: false,
    })
    expect(Array.from(absDiff.data)).not.toEqual(Array.from(plain.data))
  })

  it('menangani pembagian nol, rotasi ekstrem, dan scaling aman tanpa crash', () => {
    const source = makePattern(12, 8)
    const secondary = makePattern(6, 4, 90)
    const dividedByZero = executeOperation(source, secondary, 'arithmetic', {
      op: 'divide',
      operandType: 'scalar',
      value: 0,
    })
    expect(dividedByZero.width).toBe(12)
    expect(Number.isInteger(dividedByZero.data[0])).toBe(true)

    for (const angle of [-180, 180, 720, NaN]) {
      const rotated = executeOperation(source, null, 'rotate', {
        angle,
        interpolation: angle === 45 ? 'nearest' : 'bilinear',
        expand: true,
      })
      expect(rotated.width).toBeGreaterThan(0)
      expect(rotated.height).toBeGreaterThan(0)
      expect(Number.isInteger(rotated.data[0])).toBe(true)
    }

    const scaled = executeOperation(source, null, 'scale', {
      scaleX: 0.25,
      scaleY: 2,
      interpolation: 'nearest',
      lockAspect: false,
    })
    expect(scaled.width).toBe(3)
    expect(scaled.height).toBe(16)
    const invalidScale = executeOperation(source, null, 'scale', {
      scaleX: -2,
      scaleY: 0,
      interpolation: 'bilinear',
    })
    expect(invalidScale.width).toBe(12)
    expect(invalidScale.height).toBe(8)
  })

  it('menyediakan kernel Modul E untuk preview dan menandai operasi spasial', () => {
    expect(isSpatialFilterOperation('gaussian')).toBe(true)
    expect(isSpatialFilterOperation('mean')).toBe(true)
    expect(isSpatialFilterOperation('box')).toBe(true)
    expect(isSpatialFilterOperation('highpass')).toBe(true)
    expect(isSpatialFilterOperation('grayscale')).toBe(false)
    expect(isSpatialFilterOperation('histogram-matching')).toBe(false)

    const gaussian = kernelForOperation('gaussian', { size: 5, sigma: 1.2 })
    expect(gaussian?.size).toBe(5)
    expect(gaussian?.weightSum).toBeCloseTo(1, 6)
    expect(gaussian?.weights[0]).toHaveLength(5)

    const gaussianFallback = kernelForOperation('gaussian', { size: 4, sigma: -2 })
    expect(gaussianFallback?.size).toBe(3)
    expect(gaussianFallback?.weightSum).toBeCloseTo(1, 6)

    const mean = kernelForOperation('mean', { size: 3 })
    expect(mean?.size).toBe(3)
    expect(mean?.weightSum).toBeCloseTo(1, 6)
    expect(mean?.weights[0][0]).toBeCloseTo(1 / 9, 10)

    const box = kernelForOperation('box', { size: 7 })
    expect(box?.size).toBe(7)
    expect(box?.weightSum).toBeCloseTo(1, 6)

    const laplacian4 = kernelForOperation('highpass', { variant: 'laplacian-4' })
    expect(laplacian4?.weights[1][1]).toBe(5)
    expect(laplacian4?.weightSum).toBeCloseTo(1, 6)

    const laplacian8 = kernelForOperation('highpass', { variant: 'laplacian-8' })
    expect(laplacian8?.weights[1][1]).toBe(9)
    expect(laplacian8?.weightSum).toBeCloseTo(1, 6)

    const unsharp = kernelForOperation('highpass', {
      variant: 'unsharp-boost',
      strength: 2,
    })
    expect(unsharp?.weightSum).toBeCloseTo(1, 6)
    expect(unsharp?.weights[1][1]).toBeGreaterThan(1)

    const highpassFallback = kernelForOperation('highpass', { variant: 'tidak-ada' })
    expect(highpassFallback?.weights[1][1]).toBe(5)

    expect(kernelForOperation('grayscale', {})).toBeNull()
  })

  it('menerapkan thresholding adaptive dengan ukuran blok ganjil', () => {
    const source = makePattern(16, 12)
    for (const adaptiveMethod of ['mean', 'gaussian'] as const) {
      const result = executeOperation(source, null, 'thresholding', {
        method: 'adaptive',
        blockSize: 4,
        constant: 2,
        adaptiveMethod,
      })
      expect(result.width).toBe(16)
      expect(result.height).toBe(12)
      for (let i = 0; i < result.data.length; i += 4) {
        expect([0, 255]).toContain(result.data[i])
      }
    }
  })
})
