import type {
  ChannelStats,
  ImageStats,
  InterpolationMethod,
  PixelBuffer,
} from './types'

export type RgbaTuple = [number, number, number, number]

export function clampByte(value: number): number {
  if (Number.isNaN(value)) return 0
  if (value <= 0) return 0
  if (value >= 255) return 255
  return Math.round(value)
}

export function luminanceByte(r: number, g: number, b: number): number {
  return clampByte(0.299 * r + 0.587 * g + 0.114 * b)
}

export function createBuffer(width: number, height: number, alpha = 255): PixelBuffer {
  const w = Math.max(1, Math.floor(width))
  const h = Math.max(1, Math.floor(height))
  const data = new Uint8ClampedArray(w * h * 4)
  if (alpha !== 0) {
    for (let i = 3; i < data.length; i += 4) {
      data[i] = alpha
    }
  }
  return { width: w, height: h, data }
}

export function cloneBuffer(buffer: PixelBuffer): PixelBuffer {
  return {
    width: buffer.width,
    height: buffer.height,
    data: new Uint8ClampedArray(buffer.data),
  }
}

export function nearestSample(buffer: PixelBuffer, x: number, y: number): RgbaTuple {
  const { width, height, data } = buffer
  const sx = Math.min(width - 1, Math.max(0, Math.round(x)))
  const sy = Math.min(height - 1, Math.max(0, Math.round(y)))
  const index = (sy * width + sx) * 4
  return [data[index], data[index + 1], data[index + 2], data[index + 3]]
}

export function bilinearSample(buffer: PixelBuffer, x: number, y: number): RgbaTuple {
  const { width, height, data } = buffer
  const cx = Math.min(width - 1, Math.max(0, x))
  const cy = Math.min(height - 1, Math.max(0, y))
  const x0 = Math.floor(cx)
  const y0 = Math.floor(cy)
  const x1 = Math.min(width - 1, x0 + 1)
  const y1 = Math.min(height - 1, y0 + 1)
  const fx = cx - x0
  const fy = cy - y0
  const i00 = (y0 * width + x0) * 4
  const i10 = (y0 * width + x1) * 4
  const i01 = (y1 * width + x0) * 4
  const i11 = (y1 * width + x1) * 4
  const out: RgbaTuple = [0, 0, 0, 0]
  for (let c = 0; c < 4; c++) {
    const top = data[i00 + c] * (1 - fx) + data[i10 + c] * fx
    const bottom = data[i01 + c] * (1 - fx) + data[i11 + c] * fx
    out[c] = top * (1 - fy) + bottom * fy
  }
  return out
}

export function resampleNearest(
  source: PixelBuffer,
  targetWidth: number,
  targetHeight: number,
): PixelBuffer {
  const width = Math.max(1, Math.floor(targetWidth))
  const height = Math.max(1, Math.floor(targetHeight))
  const { width: sourceWidth, height: sourceHeight, data } = source
  const out = createBuffer(width, height, 0)
  const dest = out.data
  for (let y = 0; y < height; y++) {
    const sy = Math.min(
      sourceHeight - 1,
      Math.floor(((y + 0.5) * sourceHeight) / height),
    )
    for (let x = 0; x < width; x++) {
      const sx = Math.min(
        sourceWidth - 1,
        Math.floor(((x + 0.5) * sourceWidth) / width),
      )
      const si = (sy * sourceWidth + sx) * 4
      const di = (y * width + x) * 4
      dest[di] = data[si]
      dest[di + 1] = data[si + 1]
      dest[di + 2] = data[si + 2]
      dest[di + 3] = data[si + 3]
    }
  }
  return out
}

export function resampleBilinear(
  source: PixelBuffer,
  targetWidth: number,
  targetHeight: number,
): PixelBuffer {
  const width = Math.max(1, Math.floor(targetWidth))
  const height = Math.max(1, Math.floor(targetHeight))
  const { width: sourceWidth, height: sourceHeight } = source
  const out = createBuffer(width, height, 0)
  const dest = out.data
  for (let y = 0; y < height; y++) {
    const sy = ((y + 0.5) * sourceHeight) / height - 0.5
    for (let x = 0; x < width; x++) {
      const sx = ((x + 0.5) * sourceWidth) / width - 0.5
      const sample = bilinearSample(source, sx, sy)
      const di = (y * width + x) * 4
      dest[di] = clampByte(sample[0])
      dest[di + 1] = clampByte(sample[1])
      dest[di + 2] = clampByte(sample[2])
      dest[di + 3] = clampByte(sample[3])
    }
  }
  return out
}

export function resampleBuffer(
  source: PixelBuffer,
  targetWidth: number,
  targetHeight: number,
  interpolation: InterpolationMethod = 'bilinear',
): PixelBuffer {
  return interpolation === 'nearest'
    ? resampleNearest(source, targetWidth, targetHeight)
    : resampleBilinear(source, targetWidth, targetHeight)
}

function finalizeStats(
  sum: number,
  sumSquares: number,
  min: number,
  max: number,
  totalPixels: number,
): ChannelStats {
  if (totalPixels === 0) {
    return { mean: 0, stdDev: 0, min: 0, max: 0 }
  }
  const mean = sum / totalPixels
  const variance = Math.max(0, sumSquares / totalPixels - mean * mean)
  return { mean, stdDev: Math.sqrt(variance), min, max }
}

export function computeImageStats(buffer: PixelBuffer): ImageStats {
  const { width, height, data } = buffer
  const totalPixels = width * height
  if (totalPixels === 0) {
    const zero: ChannelStats = { mean: 0, stdDev: 0, min: 0, max: 0 }
    return {
      luminance: { ...zero },
      red: { ...zero },
      green: { ...zero },
      blue: { ...zero },
      totalPixels: 0,
    }
  }

  let sumR = 0
  let sumG = 0
  let sumB = 0
  let sumL = 0
  let sumSqR = 0
  let sumSqG = 0
  let sumSqB = 0
  let sumSqL = 0
  let minR = 255
  let maxR = 0
  let minG = 255
  let maxG = 0
  let minB = 255
  let maxB = 0
  let minL = 255
  let maxL = 0

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const l = luminanceByte(r, g, b)

    sumR += r
    sumG += g
    sumB += b
    sumL += l
    sumSqR += r * r
    sumSqG += g * g
    sumSqB += b * b
    sumSqL += l * l

    if (r < minR) minR = r
    if (r > maxR) maxR = r
    if (g < minG) minG = g
    if (g > maxG) maxG = g
    if (b < minB) minB = b
    if (b > maxB) maxB = b
    if (l < minL) minL = l
    if (l > maxL) maxL = l
  }

  return {
    luminance: finalizeStats(sumL, sumSqL, minL, maxL, totalPixels),
    red: finalizeStats(sumR, sumSqR, minR, maxR, totalPixels),
    green: finalizeStats(sumG, sumSqG, minG, maxG, totalPixels),
    blue: finalizeStats(sumB, sumSqB, minB, maxB, totalPixels),
    totalPixels,
  }
}
