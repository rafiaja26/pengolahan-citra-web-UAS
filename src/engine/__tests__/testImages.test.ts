import { describe, expect, it } from 'vitest'
import {
  DEFAULT_TEST_IMAGE_PRESET_ID,
  TEST_IMAGE_HEIGHT,
  TEST_IMAGE_PRESETS,
  TEST_IMAGE_WIDTH,
  findTestImagePreset,
  generateTestImage,
  type TestImagePresetId,
} from '../testImages'

const PRESET_IDS: TestImagePresetId[] = [
  'low-contrast',
  'noisy',
  'edges-texture',
  'geometric-mask',
]

function luminanceStats(data: Uint8ClampedArray): {
  min: number
  max: number
  distinct: Set<number>
} {
  let min = 255
  let max = 0
  const distinct = new Set<number>()
  for (let i = 0; i < data.length; i += 4) {
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])
    if (lum < min) min = lum
    if (lum > max) max = lum
    distinct.add(lum)
  }
  return { min, max, distinct }
}

describe('testImages', () => {
  it('menyediakan 4 preset deterministik dengan metadata lengkap', () => {
    expect(TEST_IMAGE_PRESETS).toHaveLength(4)
    expect(new Set(TEST_IMAGE_PRESETS.map((preset) => preset.id)).size).toBe(4)
    for (const preset of TEST_IMAGE_PRESETS) {
      expect(preset.label.length).toBeGreaterThan(0)
      expect(preset.description.length).toBeGreaterThan(0)
      expect(findTestImagePreset(preset.id)).toEqual(preset)
    }
    expect(findTestImagePreset(DEFAULT_TEST_IMAGE_PRESET_ID)).not.toBeNull()
    expect(findTestImagePreset('tidak-ada')).toBeNull()
  })

  it('menghasilkan buffer RGBA opaque dengan dimensi tetap dan tidak berbagi referensi', () => {
    for (const id of PRESET_IDS) {
      const first = generateTestImage(id)
      const second = generateTestImage(id)
      expect(first.width).toBe(TEST_IMAGE_WIDTH)
      expect(first.height).toBe(TEST_IMAGE_HEIGHT)
      expect(first.data).toHaveLength(TEST_IMAGE_WIDTH * TEST_IMAGE_HEIGHT * 4)
      expect(first.data).not.toBe(second.data)
      let identical = true
      let opaque = true
      for (let i = 0; i < first.data.length; i++) {
        if (first.data[i] !== second.data[i]) identical = false
        if (i % 4 === 3 && first.data[i] !== 255) opaque = false
      }
      expect(identical).toBe(true)
      expect(opaque).toBe(true)
    }
  })

  it('melempar error untuk id preset yang tidak dikenal', () => {
    expect(() => generateTestImage('asal' as TestImagePresetId)).toThrow(
      /tidak dikenal/i,
    )
  })

  it('preset Kontras Rendah membatasi seluruh kanal pada rentang 85..165', () => {
    const buffer = generateTestImage('low-contrast')
    let min = 255
    let max = 0
    let colored = 0
    let outOfRange = 0
    for (let i = 0; i < buffer.data.length; i += 4) {
      const r = buffer.data[i]
      const g = buffer.data[i + 1]
      const b = buffer.data[i + 2]
      for (const value of [r, g, b]) {
        if (value < 85 || value > 165) outOfRange++
        if (value < min) min = value
        if (value > max) max = value
      }
      if (r !== g || g !== b) colored++
    }
    expect(outOfRange).toBe(0)
    expect(min).toBeLessThanOrEqual(86)
    expect(max).toBeGreaterThanOrEqual(164)
    expect(colored).toBeGreaterThan(0)
  })

  it('preset Citra Ber-Noise memiliki derau salt-and-pepper dan variasi tinggi', () => {
    const buffer = generateTestImage('noisy')
    let dark = 0
    let bright = 0
    for (let i = 0; i < buffer.data.length; i += 4) {
      const r = buffer.data[i]
      const g = buffer.data[i + 1]
      const b = buffer.data[i + 2]
      if (r === 0 && g === 0 && b === 0) dark++
      if (r === 255 && g === 255 && b === 255) bright++
    }
    const stats = luminanceStats(buffer.data)
    expect(dark).toBeGreaterThan(1000)
    expect(bright).toBeGreaterThan(1000)
    expect(stats.max - stats.min).toBeGreaterThan(220)
  })

  it('preset Pola Tepi & Tekstur memuat tepi tajam, gradien, dan bidang warna RGB', () => {
    const buffer = generateTestImage('edges-texture')
    const stats = luminanceStats(buffer.data)
    expect(stats.distinct.size).toBeGreaterThan(150)
    expect(stats.min).toBeLessThan(10)
    expect(stats.max).toBeGreaterThan(245)

    let redDominant = 0
    let greenDominant = 0
    let blueDominant = 0
    let maxHorizontalStep = 0
    for (let y = 0; y < buffer.height; y++) {
      let previous = -1
      for (let x = 0; x < buffer.width; x++) {
        const i = (y * buffer.width + x) * 4
        const r = buffer.data[i]
        const g = buffer.data[i + 1]
        const b = buffer.data[i + 2]
        if (r > 180 && g < 100 && b < 100) redDominant++
        if (g > 160 && r < 100 && b < 140) greenDominant++
        if (b > 180 && r < 100 && g < 170) blueDominant++
        const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b)
        if (previous >= 0) {
          const step = Math.abs(lum - previous)
          if (step > maxHorizontalStep) maxHorizontalStep = step
        }
        previous = lum
      }
    }
    expect(redDominant).toBeGreaterThan(1000)
    expect(greenDominant).toBeGreaterThan(1000)
    expect(blueDominant).toBeGreaterThan(1000)
    expect(maxHorizontalStep).toBeGreaterThanOrEqual(200)
  })

  it('preset Mask Geometris hanya berisi piksel 0/255 dengan latar putih', () => {
    const buffer = generateTestImage('geometric-mask')
    let black = 0
    let white = 0
    let invalid = 0
    for (let i = 0; i < buffer.data.length; i += 4) {
      const value = buffer.data[i]
      if (buffer.data[i + 1] !== value || buffer.data[i + 2] !== value) invalid++
      if (value !== 0 && value !== 255) invalid++
      if (value === 0) black++
      else white++
    }
    expect(invalid).toBe(0)
    expect(black).toBeGreaterThan(5000)
    expect(white).toBeGreaterThan(5000)
    expect(buffer.data[0]).toBe(255)
    expect(buffer.data[(buffer.height - 1) * buffer.width * 4]).toBe(255)
  })
})
