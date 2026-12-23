import { describe, expect, it } from 'vitest'
import {
  adaptiveThreshold,
  adjustBrightness,
  adjustContrast,
  arithmeticOperation,
  computeOtsuThreshold,
  globalThreshold,
  imageNegative,
  intensityOperation,
  logicOperation,
  otsuThreshold,
} from '../pixelOps'
import { bufferFromGray, bufferFromRgb, grayRows } from './helpers'

describe('operasi aritmetika', () => {
  it('menunjang operasi dengan skalar dan clamp [0,255]', () => {
    const source = bufferFromGray([
      [100, 250],
      [10, 0],
    ])
    expect(
      grayRows(arithmeticOperation(source, 'add', { type: 'scalar', value: 20 })),
    ).toEqual([
      [120, 255],
      [30, 20],
    ])
    expect(
      grayRows(arithmeticOperation(source, 'subtract', { type: 'scalar', value: 20 })),
    ).toEqual([
      [80, 230],
      [0, 0],
    ])
    expect(
      grayRows(arithmeticOperation(source, 'multiply', { type: 'scalar', value: 2 })),
    ).toEqual([
      [200, 255],
      [20, 0],
    ])
    expect(
      grayRows(arithmeticOperation(source, 'divide', { type: 'scalar', value: 2 })),
    ).toEqual([
      [50, 125],
      [5, 0],
    ])
    expect(
      grayRows(arithmeticOperation(source, 'divide', { type: 'scalar', value: 0 })),
    ).toEqual([
      [100, 250],
      [10, 0],
    ])
  })

  it('melakukan operasi dua citra dengan auto-resample Citra B', () => {
    const source = bufferFromGray([
      [100, 50],
      [200, 0],
    ])
    const second = bufferFromRgb([[[50, 50, 50]]])
    const beforeSource = Array.from(source.data)
    const beforeSecond = Array.from(second.data)
    expect(
      grayRows(arithmeticOperation(source, 'add', { type: 'image', image: second })),
    ).toEqual([
      [150, 100],
      [250, 50],
    ])
    expect(
      grayRows(
        arithmeticOperation(source, 'subtract', { type: 'image', image: second }),
      ),
    ).toEqual([
      [50, 0],
      [150, 0],
    ])
    expect(
      grayRows(
        arithmeticOperation(source, 'multiply', { type: 'image', image: second }),
      ),
    ).toEqual([
      [20, 10],
      [39, 0],
    ])
    expect(
      grayRows(
        arithmeticOperation(source, 'divide', { type: 'image', image: second }),
      ),
    ).toEqual([
      [255, 255],
      [255, 0],
    ])
    expect(
      arithmeticOperation(source, 'add', { type: 'image', image: second }).width,
    ).toBe(2)
    expect(Array.from(source.data)).toEqual(beforeSource)
    expect(Array.from(second.data)).toEqual(beforeSecond)
  })

  it('mencegah division by zero saat pembagian dua citra', () => {
    const source = bufferFromGray([[100, 0]])
    const zero = bufferFromGray([[0, 0]])
    expect(
      grayRows(arithmeticOperation(source, 'divide', { type: 'image', image: zero })),
    ).toEqual([[255, 0]])
    const equal = bufferFromGray([[100, 100]])
    expect(
      grayRows(arithmeticOperation(source, 'divide', { type: 'image', image: equal })),
    ).toEqual([[255, 0]])
  })

  it('menunjang selisih absolut |A - B| untuk citra maupun skalar', () => {
    const source = bufferFromGray([
      [50, 200],
      [100, 255],
    ])
    const second = bufferFromGray([
      [150, 40],
      [100, 0],
    ])
    expect(
      grayRows(
        arithmeticOperation(
          source,
          'subtract',
          { type: 'image', image: second },
          { absolute: true },
        ),
      ),
    ).toEqual([
      [100, 160],
      [0, 255],
    ])
    expect(
      grayRows(
        arithmeticOperation(
          source,
          'subtract',
          { type: 'scalar', value: 180 },
          { absolute: true },
        ),
      ),
    ).toEqual([
      [130, 20],
      [80, 75],
    ])
    expect(
      grayRows(
        arithmeticOperation(source, 'subtract', { type: 'scalar', value: 180 }),
      ),
    ).toEqual([
      [0, 20],
      [0, 75],
    ])
  })
})

describe('operasi logika', () => {
  it('menjalankan AND, OR, XOR mode bitwise 8-bit dan NOT hanya Citra A', () => {
    const a = bufferFromGray([[0b10101010, 0b00001111]])
    const b = bufferFromGray([[0b11001100, 0b11110000]])
    const and = logicOperation(a, 'and', b)
    const or = logicOperation(a, 'or', b)
    const xor = logicOperation(a, 'xor', b)
    const notA = logicOperation(a, 'not')
    expect(and.data[0]).toBe(0b10001000)
    expect(or.data[0]).toBe(0b11101110)
    expect(xor.data[0]).toBe(0b01100110)
    expect(notA.data[0]).toBe(255 - 0b10101010)
    expect(and.data[4]).toBe(0)
    expect(or.data[4]).toBe(255)
    expect(xor.data[4]).toBe(255)
    expect(notA.data[4]).toBe(255 - 0b00001111)
  })

  it('menjalankan mode Biner untuk AND, OR, XOR, NOT dengan threshold', () => {
    const a = bufferFromGray([[200, 100]])
    const b = bufferFromGray([[250, 200]])
    expect(
      grayRows(logicOperation(a, 'and', b, { mode: 'binary', threshold: 128 })),
    ).toEqual([[255, 0]])
    expect(
      grayRows(logicOperation(a, 'or', b, { mode: 'binary', threshold: 128 })),
    ).toEqual([[255, 255]])
    expect(
      grayRows(logicOperation(a, 'xor', b, { mode: 'binary', threshold: 128 })),
    ).toEqual([[0, 255]])
    expect(
      grayRows(logicOperation(a, 'not', null, { mode: 'binary', threshold: 128 })),
    ).toEqual([[0, 255]])
  })

  it('melakukan auto-resample Citra B dan melempar galat jika Citra B tidak tersedia', () => {
    const a = bufferFromGray([[200, 100]])
    const b = bufferFromGray([[200]])
    expect(grayRows(logicOperation(a, 'and', b, { mode: 'binary' }))).toEqual([
      [255, 0],
    ])
    expect(() => logicOperation(a, 'or', null)).toThrow()
  })
})

describe('operasi intensitas', () => {
  it('Image Negative memetakan 100 -> 155', () => {
    const source = bufferFromGray([[0, 100, 255]])
    expect(grayRows(imageNegative(source))).toEqual([[255, 155, 0]])
    expect(grayRows(intensityOperation(source, 'negative'))).toEqual([[255, 155, 0]])
  })

  it('Brightness menggeser nilai dan clamp ke [0,255]', () => {
    const source = bufferFromGray([[100, 250, 10]])
    expect(grayRows(adjustBrightness(source, 30))).toEqual([[130, 255, 40]])
    expect(grayRows(adjustBrightness(source, -200))).toEqual([[0, 100, 0]])
    expect(grayRows(intensityOperation(source, 'brightness', -20))).toEqual([
      [80, 230, 0],
    ])
  })

  it('Contrast memakai faktor 259(c+255)/(255(259-c))', () => {
    const source = bufferFromGray([[100, 128, 200]])
    expect(grayRows(adjustContrast(source, 100))).toEqual([[65, 128, 255]])
    expect(grayRows(adjustContrast(source, -100))).toEqual([[116, 128, 160]])
    expect(grayRows(adjustContrast(source, 0))).toEqual([[100, 128, 200]])
  })

  it('mempertahankan kanal alpha', () => {
    const source = bufferFromRgb([[[100, 150, 200]]], 180)
    expect(imageNegative(source).data[3]).toBe(180)
    expect(adjustBrightness(source, 10).data[3]).toBe(180)
    expect(adjustContrast(source, 10).data[3]).toBe(180)
  })
})

describe('thresholding', () => {
  it('Global Thresholding membandingkan luminansi terhadap ambang', () => {
    const source = bufferFromGray([[0, 127, 128, 200, 255]])
    const before = Array.from(source.data)
    expect(grayRows(globalThreshold(source, 128))).toEqual([[0, 0, 0, 255, 255]])
    expect(grayRows(globalThreshold(source, 127))).toEqual([[0, 0, 255, 255, 255]])
    expect(Array.from(source.data)).toEqual(before)
  })

  it('Otsu menghitung ambang otomatis untuk histogram bimodal', () => {
    const source = bufferFromGray([
      [20, 20, 20, 20],
      [20, 20, 20, 20],
      [200, 200, 200, 200],
      [200, 200, 200, 200],
    ])
    const threshold = computeOtsuThreshold(source)
    expect(threshold).toBeGreaterThanOrEqual(20)
    expect(threshold).toBeLessThan(200)
    const binary = otsuThreshold(source)
    expect(grayRows(binary)[0]).toEqual([0, 0, 0, 0])
    expect(grayRows(binary)[2]).toEqual([255, 255, 255, 255])
  })

  it('Adaptive Thresholding Local Mean memakai integral image dan menangani tepi', () => {
    const source = bufferFromGray([
      [100, 100, 100, 100, 100],
      [100, 100, 100, 100, 100],
      [100, 100, 200, 100, 100],
      [100, 100, 100, 100, 100],
      [100, 100, 100, 100, 100],
    ])
    const result = adaptiveThreshold(source, {
      blockSize: 3,
      constant: 0,
      method: 'mean',
    })
    expect(result.width).toBe(5)
    expect(result.height).toBe(5)
    const rows = grayRows(result)
    expect(rows[2][2]).toBe(255)
    expect(rows[0][0]).toBe(0)
    expect(rows[0][4]).toBe(0)
    expect(rows[4][4]).toBe(0)
    const uniform = bufferFromGray(
      Array.from({ length: 5 }, () => Array<number>(5).fill(120)),
    )
    const uniformDark = adaptiveThreshold(uniform, { blockSize: 3, constant: 0 })
    expect(grayRows(uniformDark).flat().every((value) => value === 0)).toBe(true)
    const uniformBright = adaptiveThreshold(uniform, { blockSize: 3, constant: 10 })
    expect(grayRows(uniformBright).flat().every((value) => value === 255)).toBe(true)
  })

  it('Adaptive Thresholding Gaussian memisahkan objek lokal dengan benar', () => {
    const source = bufferFromGray([
      [100, 100, 100, 100, 100],
      [100, 100, 100, 100, 100],
      [100, 100, 200, 100, 100],
      [100, 100, 100, 100, 100],
      [100, 100, 100, 100, 100],
    ])
    const result = adaptiveThreshold(source, {
      blockSize: 3,
      constant: 0,
      method: 'gaussian',
    })
    const rows = grayRows(result)
    expect(rows[2][2]).toBe(255)
    expect(rows[0][0]).toBe(0)
    const uniform = bufferFromGray(
      Array.from({ length: 3 }, () => Array<number>(3).fill(120)),
    )
    const dark = adaptiveThreshold(uniform, {
      blockSize: 3,
      constant: 0,
      method: 'gaussian',
    })
    expect(grayRows(dark).flat().every((value) => value === 0)).toBe(true)
    const bright = adaptiveThreshold(uniform, {
      blockSize: 3,
      constant: 5,
      method: 'gaussian',
    })
    expect(grayRows(bright).flat().every((value) => value === 255)).toBe(true)
  })
})
