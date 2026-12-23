export interface PixelBuffer {
  width: number
  height: number
  data: Uint8ClampedArray
}

export type InterpolationMethod = 'nearest' | 'bilinear'
export type BorderMode = 'clamp' | 'zero'
export type HistogramChannel = 'gray' | 'red' | 'green' | 'blue'

export interface HistogramData {
  gray: Uint32Array
  red: Uint32Array
  green: Uint32Array
  blue: Uint32Array
  normalized: Float64Array
  cdf: Float64Array
  totalPixels: number
}

export interface ChannelHistogram {
  counts: Uint32Array
  normalized: Float64Array
  cdf: Float64Array
}

export interface ChannelStats {
  mean: number
  stdDev: number
  min: number
  max: number
}

export interface ImageStats {
  luminance: ChannelStats
  red: ChannelStats
  green: ChannelStats
  blue: ChannelStats
  totalPixels: number
}

export interface KernelMatrix {
  size: number
  weights: number[][]
  weightSum: number
}
