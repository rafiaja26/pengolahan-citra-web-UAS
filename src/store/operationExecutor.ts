import { rgbToBinary, rgbToGrayscale, rgbToHsv, rgbToYcbcr } from '../engine/color'
import { flipImage, rotateImage, scaleImage, translateImage } from '../engine/geometry'
import { histogramMatching, histogramStretching } from '../engine/histogram'
import { cloneBuffer } from '../engine/mathUtils'
import {
  adaptiveThreshold,
  arithmeticOperation,
  globalThreshold,
  intensityOperation,
  logicOperation,
  otsuThreshold,
  type ArithmeticOperation,
  type IntensityOperation,
  type LogicOperation,
} from '../engine/pixelOps'
import {
  boxFilter,
  buildKernel,
  gaussianFilter,
  highPassSharpening,
  meanFilter,
  type KernelSize,
} from '../engine/spatialFilter'
import type { InterpolationMethod, KernelMatrix, PixelBuffer } from '../engine/types'

export type OperationParamValue = number | string | boolean
export type OperationParams = Record<string, OperationParamValue>

export const DEFAULT_PARAMS_BY_OPERATION: Readonly<Record<string, OperationParams>> = {
  grayscale: { method: 'luminance' },
  binary: { threshold: 128 },
  hsv: { channel: 'composite' },
  ycbcr: { channel: 'composite' },
  arithmetic: { op: 'add', operandType: 'image', value: 50, absDiff: false },
  logic: { op: 'and', mode: 'bitwise', threshold: 128 },
  intensity: { op: 'brightness', value: 30 },
  thresholding: {
    method: 'global',
    threshold: 128,
    blockSize: 11,
    constant: 2,
    adaptiveMethod: 'mean',
  },
  histogram: {},
  'histogram-stretching': { clipPercent: 0 },
  'histogram-matching': {},
  translate: { dx: 40, dy: 24 },
  rotate: { angle: 15, interpolation: 'bilinear', expand: false },
  scale: { scaleX: 1.25, scaleY: 1.25, interpolation: 'bilinear', lockAspect: true },
  flip: { direction: 'horizontal' },
  gaussian: { size: 3, sigma: 1, borderMode: 'clamp' },
  mean: { size: 3, borderMode: 'clamp' },
  box: { size: 3, borderMode: 'clamp' },
  highpass: { variant: 'laplacian-4', strength: 1, borderMode: 'clamp' },
}

export function defaultParamsFor(operationId: string): OperationParams {
  return { ...(DEFAULT_PARAMS_BY_OPERATION[operationId] ?? {}) }
}

function pickOption<T extends string>(
  value: OperationParamValue | undefined,
  options: readonly T[],
  fallback: T,
): T {
  return typeof value === 'string' && (options as readonly string[]).includes(value)
    ? (value as T)
    : fallback
}

function asNumber(value: OperationParamValue | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function asBoolean(value: OperationParamValue | undefined, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function kernelSizeOption(value: OperationParamValue | undefined): KernelSize {
  return value === 5 || value === 7 ? value : 3
}

function interpolationOption(value: OperationParamValue | undefined): InterpolationMethod {
  return pickOption(value, ['nearest', 'bilinear'] as const, 'bilinear')
}

function borderModeOption(value: OperationParamValue | undefined): 'clamp' | 'zero' {
  return pickOption(value, ['clamp', 'zero'] as const, 'clamp')
}

function arithmeticOpOption(value: OperationParamValue | undefined): ArithmeticOperation {
  return pickOption(
    value,
    ['add', 'subtract', 'multiply', 'divide'] as const,
    'add',
  )
}

function logicOpOption(value: OperationParamValue | undefined): LogicOperation {
  return pickOption(value, ['and', 'or', 'not', 'xor'] as const, 'and')
}

function intensityOpOption(value: OperationParamValue | undefined): IntensityOperation {
  return pickOption(
    value,
    ['brightness', 'contrast', 'negative'] as const,
    'brightness',
  )
}

export function operationUsesSecondary(
  operationId: string,
  params: OperationParams,
): boolean {
  if (operationId === 'arithmetic') {
    return params.operandType !== 'scalar'
  }
  if (operationId === 'logic') {
    return logicOpOption(params.op) !== 'not'
  }
  return operationId === 'histogram-matching'
}

export const SPATIAL_FILTER_OPERATION_IDS = [
  'gaussian',
  'mean',
  'box',
  'highpass',
] as const

export function isSpatialFilterOperation(operationId: string): boolean {
  return (SPATIAL_FILTER_OPERATION_IDS as readonly string[]).includes(operationId)
}

export function kernelForOperation(
  operationId: string,
  params: OperationParams,
): KernelMatrix | null {
  switch (operationId) {
    case 'gaussian':
      return buildKernel({
        type: 'gaussian',
        size: kernelSizeOption(params.size),
        sigma: asNumber(params.sigma, 1),
      })
    case 'mean':
      return buildKernel({
        type: 'mean',
        size: kernelSizeOption(params.size),
      })
    case 'box':
      return buildKernel({
        type: 'box',
        size: kernelSizeOption(params.size),
      })
    case 'highpass': {
      const variant = pickOption(
        params.variant,
        ['laplacian-4', 'laplacian-8', 'unsharp-boost'] as const,
        'laplacian-4',
      )
      if (variant === 'unsharp-boost') {
        return buildKernel({
          type: 'unsharp-boost',
          strength: asNumber(params.strength, 1),
        })
      }
      return buildKernel({ type: variant })
    }
    default:
      return null
  }
}

export function executeOperation(
  source: PixelBuffer,
  secondary: PixelBuffer | null,
  operationId: string,
  params: OperationParams,
): PixelBuffer {
  switch (operationId) {
    case 'grayscale':
      return rgbToGrayscale(
        source,
        pickOption(
          params.method,
          ['luminance', 'average', 'lightness'] as const,
          'luminance',
        ),
      )
    case 'binary':
      return rgbToBinary(source, asNumber(params.threshold, 128))
    case 'hsv':
      return rgbToHsv(
        source,
        pickOption(
          params.channel,
          ['composite', 'h', 's', 'v'] as const,
          'composite',
        ),
      )
    case 'ycbcr':
      return rgbToYcbcr(
        source,
        pickOption(
          params.channel,
          ['composite', 'y', 'cb', 'cr'] as const,
          'composite',
        ),
      )
    case 'arithmetic': {
      const operation = arithmeticOpOption(params.op)
      const options = {
        absolute: operation === 'subtract' && asBoolean(params.absDiff, false),
      }
      if (params.operandType === 'scalar') {
        return arithmeticOperation(
          source,
          operation,
          {
            type: 'scalar',
            value: asNumber(params.value, 0),
          },
          options,
        )
      }
      return arithmeticOperation(
        source,
        operation,
        {
          type: 'image',
          image: secondary ?? source,
        },
        options,
      )
    }
    case 'logic': {
      const operation = logicOpOption(params.op)
      return logicOperation(source, operation, secondary, {
        mode: pickOption(params.mode, ['bitwise', 'binary'] as const, 'bitwise'),
        threshold: asNumber(params.threshold, 128),
      })
    }
    case 'intensity':
      return intensityOperation(
        source,
        intensityOpOption(params.op),
        asNumber(params.value, 0),
      )
    case 'thresholding': {
      const method = pickOption(
        params.method,
        ['global', 'otsu', 'adaptive'] as const,
        'global',
      )
      if (method === 'otsu') return otsuThreshold(source)
      if (method === 'adaptive') {
        return adaptiveThreshold(source, {
          blockSize: asNumber(params.blockSize, 11),
          constant: asNumber(params.constant, 2),
          method: pickOption(
            params.adaptiveMethod,
            ['mean', 'gaussian'] as const,
            'mean',
          ),
        })
      }
      return globalThreshold(source, asNumber(params.threshold, 128))
    }
    case 'histogram':
      return cloneBuffer(source)
    case 'histogram-stretching':
      return histogramStretching(source, {
        clipPercent: asNumber(params.clipPercent, 0),
      })
    case 'histogram-matching':
      return histogramMatching(source, secondary ?? source)
    case 'translate':
      return translateImage(
        source,
        asNumber(params.dx, 0),
        asNumber(params.dy, 0),
      )
    case 'rotate':
      return rotateImage(
        source,
        asNumber(params.angle, 0),
        interpolationOption(params.interpolation),
        asBoolean(params.expand, false),
      )
    case 'scale':
      return scaleImage(
        source,
        asNumber(params.scaleX, 1),
        asNumber(params.scaleY, 1),
        interpolationOption(params.interpolation),
      )
    case 'flip':
      return flipImage(
        source,
        pickOption(
          params.direction,
          ['horizontal', 'vertical', 'both'] as const,
          'horizontal',
        ),
      )
    case 'gaussian':
      return gaussianFilter(source, {
        size: kernelSizeOption(params.size),
        sigma: asNumber(params.sigma, 1),
        borderMode: borderModeOption(params.borderMode),
      })
    case 'mean':
      return meanFilter(source, {
        size: kernelSizeOption(params.size),
        borderMode: borderModeOption(params.borderMode),
      })
    case 'box':
      return boxFilter(source, {
        size: kernelSizeOption(params.size),
        borderMode: borderModeOption(params.borderMode),
      })
    case 'highpass':
      return highPassSharpening(source, {
        variant: pickOption(
          params.variant,
          ['laplacian-4', 'laplacian-8', 'unsharp-boost'] as const,
          'laplacian-4',
        ),
        strength: asNumber(params.strength, 1),
        borderMode: borderModeOption(params.borderMode),
      })
    default:
      return cloneBuffer(source)
  }
}
