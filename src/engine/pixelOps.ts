import {
  clampByte,
  createBuffer,
  luminanceByte,
  resampleBuffer,
} from './mathUtils'
import type { InterpolationMethod, PixelBuffer } from './types'

export type ArithmeticOperation = 'add' | 'subtract' | 'multiply' | 'divide'

export type ArithmeticOperand =
  | { type: 'image'; image: PixelBuffer; interpolation?: InterpolationMethod }
  | { type: 'scalar'; value: number }

export interface ArithmeticOptions {
  absolute?: boolean
}

export function arithmeticOperation(
  source: PixelBuffer,
  operation: ArithmeticOperation,
  operand: ArithmeticOperand,
  options: ArithmeticOptions = {},
): PixelBuffer {
  const { width, height, data } = source
  const out = createBuffer(width, height, 0)
  const dest = out.data
  let other: Uint8ClampedArray | null = null
  if (operand.type === 'image') {
    const resampled =
      operand.image.width === width && operand.image.height === height
        ? operand.image
        : resampleBuffer(operand.image, width, height, operand.interpolation ?? 'bilinear')
    other = resampled.data
  }
  const scalar = operand.type === 'scalar' ? operand.value : 0

  for (let i = 0; i < data.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const a = data[i + c]
      let value = 0
      if (other) {
        const b = other[i + c]
        if (operation === 'add') value = a + b
        else if (operation === 'subtract') {
          value = options.absolute ? Math.abs(a - b) : a - b
        } else if (operation === 'multiply') value = (a * b) / 255
        else value = (a * 255) / Math.max(b, 1)
      } else if (operation === 'add') {
        value = a + scalar
      } else if (operation === 'subtract') {
        value = options.absolute ? Math.abs(a - scalar) : a - scalar
      } else if (operation === 'multiply') {
        value = a * scalar
      } else {
        value = a / (Math.abs(scalar) < 1e-6 ? 1 : scalar)
      }
      dest[i + c] = clampByte(value)
    }
    dest[i + 3] = data[i + 3]
  }
  return out
}

export type LogicOperation = 'and' | 'or' | 'not' | 'xor'
export type LogicMode = 'binary' | 'bitwise'

export interface LogicOptions {
  mode?: LogicMode
  threshold?: number
  interpolation?: InterpolationMethod
}

export function logicOperation(
  source: PixelBuffer,
  operation: LogicOperation,
  second?: PixelBuffer | null,
  options: LogicOptions = {},
): PixelBuffer {
  const { width, height, data } = source
  let other: Uint8ClampedArray | null = null
  if (operation !== 'not') {
    if (!second) {
      throw new Error(`Citra kedua diperlukan untuk operasi logika ${operation}`)
    }
    const resampled =
      second.width === width && second.height === height
        ? second
        : resampleBuffer(second, width, height, options.interpolation ?? 'bilinear')
    other = resampled.data
  }

  const mode = options.mode ?? 'bitwise'
  const threshold = Math.min(255, Math.max(0, options.threshold ?? 128))
  const out = createBuffer(width, height, 0)
  const dest = out.data

  for (let i = 0; i < data.length; i += 4) {
    if (mode === 'binary') {
      const aOn = luminanceByte(data[i], data[i + 1], data[i + 2]) > threshold
      let result = false
      if (operation === 'not') {
        result = !aOn
      } else {
        const bOn = luminanceByte(other![i], other![i + 1], other![i + 2]) > threshold
        if (operation === 'and') result = aOn && bOn
        else if (operation === 'or') result = aOn || bOn
        else result = aOn !== bOn
      }
      const value = result ? 255 : 0
      dest[i] = value
      dest[i + 1] = value
      dest[i + 2] = value
    } else {
      for (let c = 0; c < 3; c++) {
        const a = data[i + c]
        let value = 0
        if (operation === 'not') value = (~a) & 0xff
        else if (operation === 'and') value = a & other![i + c]
        else if (operation === 'or') value = a | other![i + c]
        else value = a ^ other![i + c]
        dest[i + c] = value
      }
    }
    dest[i + 3] = data[i + 3]
  }
  return out
}

export type IntensityOperation = 'brightness' | 'contrast' | 'negative'

export function adjustBrightness(buffer: PixelBuffer, amount: number): PixelBuffer {
  const delta = Math.min(150, Math.max(-150, amount))
  const { width, height, data } = buffer
  const out = createBuffer(width, height, 0)
  const dest = out.data
  for (let i = 0; i < data.length; i += 4) {
    dest[i] = clampByte(data[i] + delta)
    dest[i + 1] = clampByte(data[i + 1] + delta)
    dest[i + 2] = clampByte(data[i + 2] + delta)
    dest[i + 3] = data[i + 3]
  }
  return out
}

export function adjustContrast(buffer: PixelBuffer, amount: number): PixelBuffer {
  const c = Math.min(100, Math.max(-100, amount))
  const factor = (259 * (c + 255)) / (255 * (259 - c))
  const { width, height, data } = buffer
  const out = createBuffer(width, height, 0)
  const dest = out.data
  for (let i = 0; i < data.length; i += 4) {
    dest[i] = clampByte(factor * (data[i] - 128) + 128)
    dest[i + 1] = clampByte(factor * (data[i + 1] - 128) + 128)
    dest[i + 2] = clampByte(factor * (data[i + 2] - 128) + 128)
    dest[i + 3] = data[i + 3]
  }
  return out
}

export function imageNegative(buffer: PixelBuffer): PixelBuffer {
  const { width, height, data } = buffer
  const out = createBuffer(width, height, 0)
  const dest = out.data
  for (let i = 0; i < data.length; i += 4) {
    dest[i] = 255 - data[i]
    dest[i + 1] = 255 - data[i + 1]
    dest[i + 2] = 255 - data[i + 2]
    dest[i + 3] = data[i + 3]
  }
  return out
}

export function intensityOperation(
  source: PixelBuffer,
  operation: IntensityOperation,
  value = 0,
): PixelBuffer {
  if (operation === 'brightness') return adjustBrightness(source, value)
  if (operation === 'contrast') return adjustContrast(source, value)
  return imageNegative(source)
}

export function globalThreshold(buffer: PixelBuffer, threshold: number): PixelBuffer {
  const limit = Math.min(255, Math.max(0, threshold))
  const { width, height, data } = buffer
  const out = createBuffer(width, height, 0)
  const dest = out.data
  for (let i = 0; i < data.length; i += 4) {
    const value =
      luminanceByte(data[i], data[i + 1], data[i + 2]) > limit ? 255 : 0
    dest[i] = value
    dest[i + 1] = value
    dest[i + 2] = value
    dest[i + 3] = data[i + 3]
  }
  return out
}

export function computeOtsuThreshold(buffer: PixelBuffer): number {
  const { width, height, data } = buffer
  const total = width * height
  if (total === 0) return 0
  const histogram = new Uint32Array(256)
  let sumAll = 0
  for (let i = 0; i < data.length; i += 4) {
    const lum = luminanceByte(data[i], data[i + 1], data[i + 2])
    histogram[lum]++
    sumAll += lum
  }

  let weightBackground = 0
  let sumBackground = 0
  let bestVariance = -1
  let bestThreshold = 0

  for (let t = 0; t < 256; t++) {
    weightBackground += histogram[t]
    sumBackground += t * histogram[t]
    if (weightBackground === 0) continue
    const weightForeground = total - weightBackground
    if (weightForeground === 0) break
    const meanBackground = sumBackground / weightBackground
    const meanForeground = (sumAll - sumBackground) / weightForeground
    const diff = meanBackground - meanForeground
    const variance = weightBackground * weightForeground * diff * diff
    if (variance > bestVariance) {
      bestVariance = variance
      bestThreshold = t
    }
  }
  return bestThreshold
}

export function otsuThreshold(buffer: PixelBuffer): PixelBuffer {
  return globalThreshold(buffer, computeOtsuThreshold(buffer))
}

export type AdaptiveThresholdMethod = 'mean' | 'gaussian'

export interface AdaptiveThresholdOptions {
  blockSize?: number
  constant?: number
  method?: AdaptiveThresholdMethod
}

function gaussianWeights1D(size: number, sigma: number): Float64Array {
  const weights = new Float64Array(size)
  const half = Math.floor(size / 2)
  let sum = 0
  for (let i = 0; i < size; i++) {
    const offset = i - half
    const weight = Math.exp(-(offset * offset) / (2 * sigma * sigma))
    weights[i] = weight
    sum += weight
  }
  for (let i = 0; i < size; i++) weights[i] /= sum
  return weights
}

function gaussianLocalMean(
  luminance: Float64Array,
  width: number,
  height: number,
  blockSize: number,
): Float64Array {
  const half = Math.floor(blockSize / 2)
  const sigma = 0.3 * ((blockSize - 1) * 0.5 - 1) + 0.8
  const weights = gaussianWeights1D(blockSize, sigma)
  const horizontal = new Float64Array(width * height)
  const result = new Float64Array(width * height)

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width
    for (let x = 0; x < width; x++) {
      let sum = 0
      for (let k = -half; k <= half; k++) {
        const sx = Math.min(width - 1, Math.max(0, x + k))
        sum += luminance[rowOffset + sx] * weights[k + half]
      }
      horizontal[rowOffset + x] = sum
    }
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0
      for (let k = -half; k <= half; k++) {
        const sy = Math.min(height - 1, Math.max(0, y + k))
        sum += horizontal[sy * width + x] * weights[k + half]
      }
      result[y * width + x] = sum
    }
  }
  return result
}

function localMeanIntegral(
  luminance: Float64Array,
  width: number,
  height: number,
  blockSize: number,
): Float64Array {
  const half = Math.floor(blockSize / 2)
  const stride = width + 1
  const integral = new Float64Array(stride * (height + 1))
  for (let y = 0; y < height; y++) {
    let rowSum = 0
    const rowOffset = y * width
    for (let x = 0; x < width; x++) {
      rowSum += luminance[rowOffset + x]
      integral[(y + 1) * stride + (x + 1)] = integral[y * stride + (x + 1)] + rowSum
    }
  }

  const result = new Float64Array(width * height)
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - half)
    const y1 = Math.min(height - 1, y + half)
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - half)
      const x1 = Math.min(width - 1, x + half)
      const sum =
        integral[(y1 + 1) * stride + (x1 + 1)] -
        integral[y0 * stride + (x1 + 1)] -
        integral[(y1 + 1) * stride + x0] +
        integral[y0 * stride + x0]
      const area = (x1 - x0 + 1) * (y1 - y0 + 1)
      result[y * width + x] = sum / area
    }
  }
  return result
}

export function adaptiveThreshold(
  buffer: PixelBuffer,
  options: AdaptiveThresholdOptions = {},
): PixelBuffer {
  const rawBlock = Math.max(3, Math.floor(options.blockSize ?? 11))
  const blockSize = rawBlock % 2 === 0 ? rawBlock + 1 : rawBlock
  const constant = options.constant ?? 2
  const method = options.method ?? 'mean'
  const { width, height, data } = buffer
  const luminance = new Float64Array(width * height)
  for (let p = 0, i = 0; p < width * height; p++, i += 4) {
    luminance[p] = luminanceByte(data[i], data[i + 1], data[i + 2])
  }
  const localMean =
    method === 'gaussian'
      ? gaussianLocalMean(luminance, width, height, blockSize)
      : localMeanIntegral(luminance, width, height, blockSize)

  const out = createBuffer(width, height, 0)
  const dest = out.data
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x
      const i = p * 4
      const value = luminance[p] > localMean[p] - constant ? 255 : 0
      dest[i] = value
      dest[i + 1] = value
      dest[i + 2] = value
      dest[i + 3] = data[i + 3]
    }
  }
  return out
}
