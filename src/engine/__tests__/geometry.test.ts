import { describe, expect, it } from 'vitest'
import { flipImage, rotateImage, scaleImage, translateImage } from '../geometry'
import { bufferFromGray, grayRows } from './helpers'

describe('translateImage', () => {
  it('menggeser citra dan mengisi area kosong dengan hitam', () => {
    const source = bufferFromGray([
      [10, 20, 30],
      [40, 50, 60],
      [70, 80, 90],
    ])
    const before = Array.from(source.data)
    const shifted = translateImage(source, 1, 0)
    expect(grayRows(shifted)).toEqual([
      [0, 10, 20],
      [0, 40, 50],
      [0, 70, 80],
    ])
    expect(shifted.data[3]).toBe(255)
    const down = translateImage(source, 0, 1)
    expect(grayRows(down)).toEqual([
      [0, 0, 0],
      [10, 20, 30],
      [40, 50, 60],
    ])
    expect(Array.from(source.data)).toEqual(before)
  })
})

describe('rotateImage', () => {
  const source = bufferFromGray([
    [40, 80],
    [120, 200],
  ])

  it('rotasi 0 derajat mengembalikan citra identik', () => {
    expect(grayRows(rotateImage(source, 0, 'nearest'))).toEqual([
      [40, 80],
      [120, 200],
    ])
    expect(grayRows(rotateImage(source, 0, 'bilinear'))).toEqual([
      [40, 80],
      [120, 200],
    ])
  })

  it('rotasi 90 derajat searah jarum jam memakai inverse mapping nearest', () => {
    const result = rotateImage(source, 90, 'nearest')
    expect(grayRows(result)).toEqual([
      [120, 40],
      [200, 80],
    ])
    expect(result.width).toBe(2)
    expect(result.height).toBe(2)
  })

  it('rotasi 180 dan -90 derajat konsisten', () => {
    expect(grayRows(rotateImage(source, 180, 'nearest'))).toEqual([
      [200, 120],
      [80, 40],
    ])
    expect(grayRows(rotateImage(source, -90, 'nearest'))).toEqual([
      [80, 200],
      [40, 120],
    ])
  })

  it('expandCanvas memperluas kanvas sesuai bounding box rotasi', () => {
    const expanded = rotateImage(
      bufferFromGray([
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ]),
      45,
      'nearest',
      true,
    )
    expect(expanded.width).toBe(5)
    expect(expanded.height).toBe(5)
    expect(grayRows(expanded)[2][2]).toBe(5)
    expect(grayRows(expanded)[0][0]).toBe(0)
    const rotated90 = rotateImage(source, 90, 'nearest', true)
    expect(rotated90.width).toBe(2)
    expect(rotated90.height).toBe(2)
  })

  it('rotasi bilinear menghasilkan integer dalam rentang dan tidak memutasi input', () => {
    const before = Array.from(source.data)
    const result = rotateImage(source, 30, 'bilinear')
    for (const value of result.data) {
      expect(Number.isInteger(value)).toBe(true)
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(255)
    }
    expect(Array.from(source.data)).toEqual(before)
  })
})

describe('scaleImage', () => {
  const source = bufferFromGray([
    [0, 100],
    [200, 255],
  ])

  it('scaleImage nearest memperbesar dimensi 2x dengan inverse mapping', () => {
    const result = scaleImage(source, 2, 2, 'nearest')
    expect(result.width).toBe(4)
    expect(result.height).toBe(4)
    expect(grayRows(result)).toEqual([
      [0, 0, 100, 100],
      [0, 0, 100, 100],
      [200, 200, 255, 255],
      [200, 200, 255, 255],
    ])
  })

  it('scaleImage bilinear menghasilkan interpolasi halus tanpa tepi gelap', () => {
    const result = scaleImage(source, 2, 2, 'bilinear')
    expect(result.width).toBe(4)
    expect(result.height).toBe(4)
    expect(grayRows(result)[0]).toEqual([0, 25, 75, 100])
    expect(grayRows(result)[3]).toEqual([200, 214, 241, 255])
  })

  it('scaleImage mendukung penskalaan non-uniform dan citra konstan', () => {
    const wide = bufferFromGray([
      [10, 20, 30, 40],
      [50, 60, 70, 80],
    ])
    const half = scaleImage(wide, 0.5, 1, 'nearest')
    expect(half.width).toBe(2)
    expect(half.height).toBe(2)
    expect(grayRows(half)).toEqual([
      [20, 40],
      [60, 80],
    ])
    const constant = bufferFromGray([
      [120, 120],
      [120, 120],
    ])
    expect(grayRows(scaleImage(constant, 2, 2, 'bilinear'))).toEqual([
      [120, 120, 120, 120],
      [120, 120, 120, 120],
      [120, 120, 120, 120],
      [120, 120, 120, 120],
    ])
  })
})

describe('flipImage', () => {
  const source = bufferFromGray([
    [1, 2],
    [3, 4],
  ])

  it('mendukung flip horizontal, vertikal, dan both', () => {
    expect(grayRows(flipImage(source, 'horizontal'))).toEqual([
      [2, 1],
      [4, 3],
    ])
    expect(grayRows(flipImage(source, 'vertical'))).toEqual([
      [3, 4],
      [1, 2],
    ])
    expect(grayRows(flipImage(source, 'both'))).toEqual([
      [4, 3],
      [2, 1],
    ])
    expect(grayRows(flipImage(source))).toEqual([
      [2, 1],
      [4, 3],
    ])
    expect(grayRows(source)).toEqual([
      [1, 2],
      [3, 4],
    ])
  })
})
