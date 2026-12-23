import { clampByte, createBuffer, luminanceByte } from './mathUtils'
import type { PixelBuffer } from './types'

export type GrayscaleMethod = 'luminance' | 'average' | 'lightness'
export type HsvChannel = 'composite' | 'h' | 's' | 'v'
export type YcbcrChannel = 'composite' | 'y' | 'cb' | 'cr'

export interface HsvPixel {
  h: number
  s: number
  v: number
}

export interface YcbcrPixel {
  y: number
  cb: number
  cr: number
}

export function rgbToGrayscale(
  buffer: PixelBuffer,
  method: GrayscaleMethod = 'luminance',
): PixelBuffer {
  const { width, height, data } = buffer
  const out = createBuffer(width, height, 0)
  const dest = out.data
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    let value = 0
    if (method === 'average') {
      value = clampByte((r + g + b) / 3)
    } else if (method === 'lightness') {
      value = clampByte((Math.max(r, g, b) + Math.min(r, g, b)) / 2)
    } else {
      value = luminanceByte(r, g, b)
    }
    dest[i] = value
    dest[i + 1] = value
    dest[i + 2] = value
    dest[i + 3] = data[i + 3]
  }
  return out
}

export function rgbToBinary(buffer: PixelBuffer, threshold = 128): PixelBuffer {
  const { width, height, data } = buffer
  const limit = Math.min(255, Math.max(0, threshold))
  const out = createBuffer(width, height, 0)
  const dest = out.data
  for (let i = 0; i < data.length; i += 4) {
    const value = luminanceByte(data[i], data[i + 1], data[i + 2]) > limit ? 255 : 0
    dest[i] = value
    dest[i + 1] = value
    dest[i + 2] = value
    dest[i + 3] = data[i + 3]
  }
  return out
}

function computeHsv(r: number, g: number, b: number): HsvPixel {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min
  let h = 0
  if (delta > 0) {
    if (max === rn) {
      h = 60 * (((gn - bn) / delta) % 6)
    } else if (max === gn) {
      h = 60 * ((bn - rn) / delta + 2)
    } else {
      h = 60 * ((rn - gn) / delta + 4)
    }
  }
  if (h < 0) h += 360
  if (h >= 360) h -= 360
  const s = max === 0 ? 0 : delta / max
  return { h, s, v: max }
}

function computeYcbcr(r: number, g: number, b: number): YcbcrPixel {
  return {
    y: clampByte(0.299 * r + 0.587 * g + 0.114 * b),
    cb: clampByte(128 - 0.168736 * r - 0.331264 * g + 0.5 * b),
    cr: clampByte(128 + 0.5 * r - 0.418688 * g - 0.081312 * b),
  }
}

export function rgbToHsv(
  buffer: PixelBuffer,
  channel: HsvChannel = 'composite',
): PixelBuffer {
  const { width, height, data } = buffer
  const out = createBuffer(width, height, 0)
  const dest = out.data
  for (let i = 0; i < data.length; i += 4) {
    const hsv = computeHsv(data[i], data[i + 1], data[i + 2])
    const hByte = clampByte((hsv.h / 360) * 255)
    const sByte = clampByte(hsv.s * 255)
    const vByte = clampByte(hsv.v * 255)
    if (channel === 'h') {
      dest[i] = hByte
      dest[i + 1] = hByte
      dest[i + 2] = hByte
    } else if (channel === 's') {
      dest[i] = sByte
      dest[i + 1] = sByte
      dest[i + 2] = sByte
    } else if (channel === 'v') {
      dest[i] = vByte
      dest[i + 1] = vByte
      dest[i + 2] = vByte
    } else {
      dest[i] = hByte
      dest[i + 1] = sByte
      dest[i + 2] = vByte
    }
    dest[i + 3] = data[i + 3]
  }
  return out
}

export function readHsvAt(buffer: PixelBuffer, x: number, y: number): HsvPixel | null {
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    x < 0 ||
    y < 0 ||
    x >= buffer.width ||
    y >= buffer.height
  ) {
    return null
  }
  const index = (y * buffer.width + x) * 4
  return computeHsv(buffer.data[index], buffer.data[index + 1], buffer.data[index + 2])
}

export function rgbToYcbcr(
  buffer: PixelBuffer,
  channel: YcbcrChannel = 'composite',
): PixelBuffer {
  const { width, height, data } = buffer
  const out = createBuffer(width, height, 0)
  const dest = out.data
  for (let i = 0; i < data.length; i += 4) {
    const ycbcr = computeYcbcr(data[i], data[i + 1], data[i + 2])
    if (channel === 'y') {
      dest[i] = ycbcr.y
      dest[i + 1] = ycbcr.y
      dest[i + 2] = ycbcr.y
    } else if (channel === 'cb') {
      dest[i] = ycbcr.cb
      dest[i + 1] = ycbcr.cb
      dest[i + 2] = ycbcr.cb
    } else if (channel === 'cr') {
      dest[i] = ycbcr.cr
      dest[i + 1] = ycbcr.cr
      dest[i + 2] = ycbcr.cr
    } else {
      dest[i] = ycbcr.y
      dest[i + 1] = ycbcr.cb
      dest[i + 2] = ycbcr.cr
    }
    dest[i + 3] = data[i + 3]
  }
  return out
}

export function readYcbcrAt(
  buffer: PixelBuffer,
  x: number,
  y: number,
): YcbcrPixel | null {
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    x < 0 ||
    y < 0 ||
    x >= buffer.width ||
    y >= buffer.height
  ) {
    return null
  }
  const index = (y * buffer.width + x) * 4
  return computeYcbcr(buffer.data[index], buffer.data[index + 1], buffer.data[index + 2])
}
