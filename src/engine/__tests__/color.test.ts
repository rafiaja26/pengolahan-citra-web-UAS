import { describe, expect, it } from 'vitest'
import {
  readHsvAt,
  readYcbcrAt,
  rgbToBinary,
  rgbToGrayscale,
  rgbToHsv,
  rgbToYcbcr,
} from '../color'
import { bufferFromGray, bufferFromRgb, grayRows } from './helpers'

describe('rgbToGrayscale', () => {
  it('menggunakan luminansi 0.299R + 0.587G + 0.114B', () => {
    const source = bufferFromRgb([
      [
        [255, 255, 255],
        [0, 0, 0],
        [100, 100, 100],
        [255, 0, 0],
      ],
      [
        [0, 255, 0],
        [0, 0, 255],
        [100, 200, 50],
        [10, 20, 30],
      ],
    ])
    const before = Array.from(source.data)
    const result = rgbToGrayscale(source)
    expect(grayRows(result)).toEqual([
      [255, 0, 100, 76],
      [150, 29, 153, 18],
    ])
    expect(Array.from(source.data)).toEqual(before)
    for (let i = 0; i < result.data.length; i += 4) {
      expect(result.data[i]).toBe(result.data[i + 1])
      expect(result.data[i]).toBe(result.data[i + 2])
      expect(result.data[i + 3]).toBe(255)
    }
  })

  it('mendukung metode average dan lightness', () => {
    const source = bufferFromRgb([
      [
        [100, 200, 50],
        [255, 0, 0],
      ],
    ])
    expect(grayRows(rgbToGrayscale(source, 'average'))).toEqual([[117, 85]])
    expect(grayRows(rgbToGrayscale(source, 'lightness'))).toEqual([[125, 128]])
  })
})

describe('rgbToBinary', () => {
  it('melakukan thresholding luminansi dengan ambang T', () => {
    const source = bufferFromGray([[0, 127, 128, 200, 255]])
    expect(grayRows(rgbToBinary(source, 128))).toEqual([[0, 0, 0, 255, 255]])
    expect(grayRows(rgbToBinary(source, 127))).toEqual([[0, 0, 255, 255, 255]])
    const result = rgbToBinary(source, 128)
    expect(result.width).toBe(5)
    expect(result.height).toBe(1)
  })
})

describe('rgbToHsv', () => {
  it('mengonversi RGB ke HSV komposit dan menyediakan pembaca nilai asli', () => {
    const source = bufferFromRgb([
      [
        [255, 0, 0],
        [0, 255, 0],
        [0, 0, 255],
        [255, 255, 0],
      ],
      [
        [255, 255, 255],
        [0, 0, 0],
        [128, 128, 128],
        [0, 255, 255],
      ],
    ])
    const composite = rgbToHsv(source)
    expect(Array.from(composite.data.slice(0, 4))).toEqual([0, 255, 255, 255])
    expect(Array.from(composite.data.slice(4, 8))).toEqual([85, 255, 255, 255])
    expect(Array.from(composite.data.slice(8, 12))).toEqual([170, 255, 255, 255])
    expect(Array.from(composite.data.slice(12, 16))).toEqual([43, 255, 255, 255])
    expect(Array.from(composite.data.slice(16, 20))).toEqual([0, 0, 255, 255])
    expect(Array.from(composite.data.slice(20, 24))).toEqual([0, 0, 0, 255])
    expect(Array.from(composite.data.slice(24, 28))).toEqual([0, 0, 128, 255])
    expect(Array.from(composite.data.slice(28, 32))).toEqual([128, 255, 255, 255])

    expect(readHsvAt(source, 0, 0)).toEqual({ h: 0, s: 1, v: 1 })
    expect(readHsvAt(source, 1, 0)).toEqual({ h: 120, s: 1, v: 1 })
    expect(readHsvAt(source, 2, 0)).toEqual({ h: 240, s: 1, v: 1 })
    const yellow = readHsvAt(source, 3, 0)
    expect(yellow?.h).toBeCloseTo(60, 10)
    expect(yellow?.s).toBeCloseTo(1, 10)
    expect(yellow?.v).toBeCloseTo(1, 10)
    expect(readHsvAt(source, 0, 1)).toEqual({ h: 0, s: 0, v: 1 })
    expect(readHsvAt(source, 5, 5)).toBeNull()
  })

  it('mendukung visualisasi kanal tunggal H, S, V', () => {
    const source = bufferFromRgb([
      [
        [255, 0, 0],
        [128, 128, 128],
      ],
    ])
    expect(grayRows(rgbToHsv(source, 'h'))).toEqual([[0, 0]])
    expect(grayRows(rgbToHsv(source, 's'))).toEqual([[255, 0]])
    expect(grayRows(rgbToHsv(source, 'v'))).toEqual([[255, 128]])
  })
})

describe('rgbToYcbcr', () => {
  it('mengonversi RGB ke YCbCr BT.601 penuh dan menyediakan pembaca nilai asli', () => {
    const source = bufferFromRgb([
      [
        [255, 255, 255],
        [0, 0, 0],
        [255, 0, 0],
        [0, 255, 0],
      ],
      [
        [0, 0, 255],
        [128, 128, 128],
        [100, 150, 200],
        [10, 20, 30],
      ],
    ])
    expect(readYcbcrAt(source, 0, 0)).toEqual({ y: 255, cb: 128, cr: 128 })
    expect(readYcbcrAt(source, 1, 0)).toEqual({ y: 0, cb: 128, cr: 128 })
    expect(readYcbcrAt(source, 2, 0)).toEqual({ y: 76, cb: 85, cr: 255 })
    expect(readYcbcrAt(source, 3, 0)).toEqual({ y: 150, cb: 44, cr: 21 })
    expect(readYcbcrAt(source, 0, 1)).toEqual({ y: 29, cb: 255, cr: 107 })
    expect(readYcbcrAt(source, 9, 9)).toBeNull()

    const composite = rgbToYcbcr(source)
    expect(Array.from(composite.data.slice(8, 12))).toEqual([76, 85, 255, 255])
    expect(grayRows(rgbToYcbcr(source, 'y'))[0]).toEqual([255, 0, 76, 150])
    expect(grayRows(rgbToYcbcr(source, 'cb'))[0]).toEqual([128, 128, 85, 44])
    expect(grayRows(rgbToYcbcr(source, 'cr'))[0]).toEqual([128, 128, 255, 21])
  })
})

describe('kanal alpha', () => {
  it('dipertahankan oleh seluruh konversi warna', () => {
    const source = bufferFromRgb([[[100, 150, 200]]], 200)
    expect(rgbToGrayscale(source).data[3]).toBe(200)
    expect(rgbToHsv(source).data[3]).toBe(200)
    expect(rgbToYcbcr(source).data[3]).toBe(200)
    expect(rgbToBinary(source, 50).data[3]).toBe(200)
  })
})
