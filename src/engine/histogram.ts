import { clampByte, createBuffer, luminanceByte } from './mathUtils'
import type {
  ChannelHistogram,
  HistogramChannel,
  HistogramData,
  PixelBuffer,
} from './types'

function channelCounts(buffer: PixelBuffer, channel: HistogramChannel): Uint32Array {
  const counts = new Uint32Array(256)
  const { data } = buffer
  for (let i = 0; i < data.length; i += 4) {
    let value = 0
    if (channel === 'gray') {
      value = luminanceByte(data[i], data[i + 1], data[i + 2])
    } else if (channel === 'red') {
      value = data[i]
    } else if (channel === 'green') {
      value = data[i + 1]
    } else {
      value = data[i + 2]
    }
    counts[value]++
  }
  return counts
}

function finalizeChannelHistogram(
  counts: Uint32Array,
  totalPixels: number,
): ChannelHistogram {
  const normalized = new Float64Array(256)
  const cdf = new Float64Array(256)
  if (totalPixels <= 0) {
    return { counts, normalized, cdf }
  }
  let cumulative = 0
  for (let i = 0; i < 256; i++) {
    normalized[i] = counts[i] / totalPixels
    cumulative += counts[i]
    cdf[i] = cumulative / totalPixels
  }
  return { counts, normalized, cdf }
}

export function computeChannelHistogram(
  buffer: PixelBuffer,
  channel: HistogramChannel,
): ChannelHistogram {
  const totalPixels = buffer.width * buffer.height
  return finalizeChannelHistogram(channelCounts(buffer, channel), totalPixels)
}

export function computeHistogram(buffer: PixelBuffer): HistogramData {
  const totalPixels = buffer.width * buffer.height
  const gray = channelCounts(buffer, 'gray')
  const red = channelCounts(buffer, 'red')
  const green = channelCounts(buffer, 'green')
  const blue = channelCounts(buffer, 'blue')
  const grayHistogram = finalizeChannelHistogram(gray, totalPixels)
  return {
    gray,
    red,
    green,
    blue,
    normalized: grayHistogram.normalized,
    cdf: grayHistogram.cdf,
    totalPixels,
  }
}

export interface HistogramStretchingOptions {
  clipPercent?: number
}

function computeBounds(
  counts: Uint32Array,
  totalPixels: number,
  clipPercent: number,
): { low: number; high: number } {
  const clip = Math.min(49, Math.max(0, clipPercent)) / 100
  if (clip <= 0) {
    let low = 0
    while (low < 255 && counts[low] === 0) low++
    let high = 255
    while (high > 0 && counts[high] === 0) high--
    return { low, high }
  }
  const lowerTarget = totalPixels * clip
  const upperTarget = totalPixels * (1 - clip)
  let cumulative = 0
  let low = 0
  let high = 255
  let lowFound = false
  let highFound = false
  for (let i = 0; i < 256; i++) {
    cumulative += counts[i]
    if (!lowFound && cumulative >= lowerTarget) {
      low = i
      lowFound = true
    }
    if (!highFound && cumulative >= upperTarget) {
      high = i
      highFound = true
    }
  }
  return { low, high }
}

function buildStretchLut(
  counts: Uint32Array,
  totalPixels: number,
  clipPercent: number,
): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256)
  const { low, high } = computeBounds(counts, totalPixels, clipPercent)
  if (high <= low) {
    for (let i = 0; i < 256; i++) lut[i] = i
    return lut
  }
  const scale = 255 / (high - low)
  for (let i = 0; i < 256; i++) {
    lut[i] = clampByte((i - low) * scale)
  }
  return lut
}

export function histogramStretching(
  buffer: PixelBuffer,
  options: HistogramStretchingOptions = {},
): PixelBuffer {
  const { width, height, data } = buffer
  const totalPixels = width * height
  const clipPercent = options.clipPercent ?? 0
  const redLut = buildStretchLut(channelCounts(buffer, 'red'), totalPixels, clipPercent)
  const greenLut = buildStretchLut(
    channelCounts(buffer, 'green'),
    totalPixels,
    clipPercent,
  )
  const blueLut = buildStretchLut(
    channelCounts(buffer, 'blue'),
    totalPixels,
    clipPercent,
  )
  const out = createBuffer(width, height, 0)
  const dest = out.data
  for (let i = 0; i < data.length; i += 4) {
    dest[i] = redLut[data[i]]
    dest[i + 1] = greenLut[data[i + 1]]
    dest[i + 2] = blueLut[data[i + 2]]
    dest[i + 3] = data[i + 3]
  }
  return out
}

function cdfFromCounts(counts: Uint32Array, totalPixels: number): Float64Array {
  const cdf = new Float64Array(256)
  if (totalPixels <= 0) return cdf
  let cumulative = 0
  for (let i = 0; i < 256; i++) {
    cumulative += counts[i]
    cdf[i] = cumulative / totalPixels
  }
  return cdf
}

function buildMatchLut(
  sourceCdf: Float64Array,
  referenceCdf: Float64Array,
): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256)
  let z = 0
  for (let r = 0; r < 256; r++) {
    const target = sourceCdf[r]
    while (z < 255 && referenceCdf[z] + 1e-12 < target) z++
    lut[r] = z
  }
  return lut
}

export function histogramMatching(
  source: PixelBuffer,
  reference: PixelBuffer,
): PixelBuffer {
  const { width, height, data } = source
  const sourceTotal = width * height
  const referenceTotal = reference.width * reference.height

  const channelLuts = (
    [
      ['red', 0],
      ['green', 1],
      ['blue', 2],
    ] as const
  ).map(([channel, offset]) => {
    const sourceCdf = cdfFromCounts(channelCounts(source, channel), sourceTotal)
    const referenceCdf = cdfFromCounts(
      channelCounts(reference, channel),
      referenceTotal,
    )
    return { offset, lut: buildMatchLut(sourceCdf, referenceCdf) }
  })

  const out = createBuffer(width, height, 0)
  const dest = out.data
  for (let i = 0; i < data.length; i += 4) {
    for (const { offset, lut } of channelLuts) {
      dest[i + offset] = lut[data[i + offset]]
    }
    dest[i + 3] = data[i + 3]
  }
  return out
}
