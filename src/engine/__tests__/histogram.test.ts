import { describe, expect, it } from 'vitest'
import {
  computeChannelHistogram,
  computeHistogram,
  histogramMatching,
  histogramStretching,
} from '../histogram'
import { bufferFromGray, bufferFromRgb, grayRows } from './helpers'

describe('computeHistogram', () => {
  it('menghitung histogram grayscale/RGB, normalisasi p(r_k), dan CDF', () => {
    const source = bufferFromGray([
      [0, 64],
      [128, 255],
    ])
    const histogram = computeHistogram(source)
    expect(histogram.totalPixels).toBe(4)
    expect(histogram.gray[0]).toBe(1)
    expect(histogram.gray[64]).toBe(1)
    expect(histogram.gray[128]).toBe(1)
    expect(histogram.gray[255]).toBe(1)
    expect(histogram.red[0]).toBe(1)
    expect(histogram.normalized[0]).toBeCloseTo(0.25, 10)
    const totalProbability = Array.from(histogram.normalized).reduce(
      (total, probability) => total + probability,
      0,
    )
    expect(totalProbability).toBeCloseTo(1.0, 6)
    expect(histogram.cdf[0]).toBeCloseTo(0.25, 10)
    expect(histogram.cdf[64]).toBeCloseTo(0.5, 10)
    expect(histogram.cdf[128]).toBeCloseTo(0.75, 10)
    expect(histogram.cdf[255]).toBeCloseTo(1.0, 10)
  })

  it('menghitung histogram kanal RGB terpisah', () => {
    const source = bufferFromRgb([
      [
        [10, 20, 30],
        [10, 200, 30],
      ],
    ])
    const red = computeChannelHistogram(source, 'red')
    const green = computeChannelHistogram(source, 'green')
    const blue = computeChannelHistogram(source, 'blue')
    expect(red.counts[10]).toBe(2)
    expect(red.normalized[10]).toBe(1)
    expect(green.counts[20]).toBe(1)
    expect(green.counts[200]).toBe(1)
    expect(blue.counts[30]).toBe(2)
    expect(blue.cdf[30]).toBe(1)
  })
})

describe('histogramStretching', () => {
  it('memetakan min-max ke [0,255] secara linear', () => {
    const source = bufferFromGray([
      [50, 100],
      [150, 200],
    ])
    const result = histogramStretching(source)
    expect(grayRows(result)).toEqual([
      [0, 85],
      [170, 255],
    ])
    expect(result.width).toBe(2)
  })

  it('mempertahankan citra konstan tanpa NaN', () => {
    const source = bufferFromGray([
      [120, 120],
      [120, 120],
    ])
    const result = histogramStretching(source)
    expect(grayRows(result)).toEqual([
      [120, 120],
      [120, 120],
    ])
  })

  it('mendukung persentil clipping', () => {
    const source = bufferFromGray([
      [0, 100, 100, 100, 100, 100, 100, 100, 100, 255],
    ])
    expect(grayRows(histogramStretching(source))[0]).toEqual([
      0, 100, 100, 100, 100, 100, 100, 100, 100, 255,
    ])
    const clipped = histogramStretching(source, { clipPercent: 10 })
    expect(grayRows(clipped)[0]).toEqual([
      0, 255, 255, 255, 255, 255, 255, 255, 255, 255,
    ])
  })
})

describe('histogramMatching', () => {
  it('mencocokkan histogram sumber ke referensi memakai CDF', () => {
    const source = bufferFromGray([
      [50, 100],
      [150, 200],
    ])
    const reference = bufferFromGray([[0, 85, 170, 255]])
    const result = histogramMatching(source, reference)
    expect(result.width).toBe(2)
    expect(result.height).toBe(2)
    expect(grayRows(result)).toEqual([
      [0, 85],
      [170, 255],
    ])
  })

  it('tidak memutasi buffer sumber maupun referensi', () => {
    const source = bufferFromGray([
      [50, 100],
      [150, 200],
    ])
    const reference = bufferFromGray([[0, 85, 170, 255]])
    const sourceSnapshot = Array.from(source.data)
    const referenceSnapshot = Array.from(reference.data)
    histogramMatching(source, reference)
    expect(Array.from(source.data)).toEqual(sourceSnapshot)
    expect(Array.from(reference.data)).toEqual(referenceSnapshot)
  })
})
