import { describe, expect, it } from 'vitest'
import {
  bilinearSample,
  clampByte,
  computeImageStats,
  resampleBilinear,
  resampleBuffer,
  resampleNearest,
} from '../mathUtils'
import { bufferFromGray, bufferFromRgb, grayRows } from './helpers'

describe('clampByte', () => {
  it('meng-clamp nilai ke rentang 0..255 dan membulatkan', () => {
    expect(clampByte(-10)).toBe(0)
    expect(clampByte(300)).toBe(255)
    expect(clampByte(127.6)).toBe(128)
    expect(clampByte(0)).toBe(0)
    expect(clampByte(255)).toBe(255)
    expect(clampByte(Number.NaN)).toBe(0)
  })
})

describe('resample citra', () => {
  it('resampleNearest menggandakan piksel 2x2 ke 4x4 tanpa memutasi input', () => {
    const source = bufferFromGray([
      [10, 20],
      [30, 40],
    ])
    const before = Array.from(source.data)
    const result = resampleNearest(source, 4, 4)
    expect(result.width).toBe(4)
    expect(result.height).toBe(4)
    expect(grayRows(result)).toEqual([
      [10, 10, 20, 20],
      [10, 10, 20, 20],
      [30, 30, 40, 40],
      [30, 30, 40, 40],
    ])
    expect(Array.from(source.data)).toEqual(before)
  })

  it('resampleBilinear menghasilkan interpolasi halus dan dimensi sesuai target', () => {
    const source = bufferFromGray([[0, 255]])
    const result = resampleBilinear(source, 3, 1)
    expect(result.width).toBe(3)
    expect(result.height).toBe(1)
    expect(grayRows(result)).toEqual([[0, 128, 255]])
  })

  it('resampleBuffer memilih metode interpolasi nearest atau bilinear', () => {
    const source = bufferFromGray([[0, 255]])
    expect(grayRows(resampleBuffer(source, 3, 1, 'nearest'))).toEqual([[0, 255, 255]])
    expect(grayRows(resampleBuffer(source, 3, 1, 'bilinear'))).toEqual([[0, 128, 255]])
  })

  it('bilinearSample menginterpolasi empat piksel tetangga', () => {
    const source = bufferFromGray([
      [0, 100],
      [200, 255],
    ])
    const sample = bilinearSample(source, 0.5, 0.5)
    expect(sample[0]).toBeCloseTo(138.75, 6)
    expect(sample[3]).toBe(255)
  })
})

describe('computeImageStats', () => {
  it('menghitung statistik luminansi dan RGB secara real-time', () => {
    const buffer = bufferFromRgb([
      [
        [255, 0, 0],
        [0, 255, 0],
      ],
      [
        [0, 0, 255],
        [255, 255, 255],
      ],
    ])
    const stats = computeImageStats(buffer)
    expect(stats.totalPixels).toBe(4)
    expect(stats.red.mean).toBe(127.5)
    expect(stats.red.min).toBe(0)
    expect(stats.red.max).toBe(255)
    expect(stats.green.mean).toBe(127.5)
    expect(stats.blue.mean).toBe(127.5)
    const luminance = [76, 150, 29, 255]
    const mean = luminance.reduce((total, value) => total + value, 0) / 4
    expect(stats.luminance.mean).toBeCloseTo(mean, 6)
    expect(stats.luminance.min).toBe(29)
    expect(stats.luminance.max).toBe(255)
  })

  it('memberikan stdDev 0 dan min/max seragam untuk citra konstan', () => {
    const stats = computeImageStats(
      bufferFromGray([
        [120, 120],
        [120, 120],
      ]),
    )
    expect(stats.luminance.mean).toBe(120)
    expect(stats.luminance.stdDev).toBe(0)
    expect(stats.luminance.min).toBe(120)
    expect(stats.luminance.max).toBe(120)
    expect(stats.red.mean).toBe(120)
  })

  it('menghitung simpangan baku populasi untuk dua nilai', () => {
    const stats = computeImageStats(bufferFromGray([[100, 200]]))
    expect(stats.luminance.mean).toBe(150)
    expect(stats.luminance.stdDev).toBeCloseTo(50, 6)
  })
})
