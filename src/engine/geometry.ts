import { bilinearSample, clampByte, createBuffer, nearestSample } from './mathUtils'
import type { InterpolationMethod, PixelBuffer } from './types'

export type FlipDirection = 'horizontal' | 'vertical' | 'both'

export function translateImage(source: PixelBuffer, dx: number, dy: number): PixelBuffer {
  const { width, height, data } = source
  const shiftX = Math.round(dx)
  const shiftY = Math.round(dy)
  const out = createBuffer(width, height, 0)
  const dest = out.data
  for (let y = 0; y < height; y++) {
    const sy = y - shiftY
    for (let x = 0; x < width; x++) {
      const sx = x - shiftX
      const di = (y * width + x) * 4
      if (sx < 0 || sx >= width || sy < 0 || sy >= height) {
        dest[di] = 0
        dest[di + 1] = 0
        dest[di + 2] = 0
        dest[di + 3] = 255
      } else {
        const si = (sy * width + sx) * 4
        dest[di] = data[si]
        dest[di + 1] = data[si + 1]
        dest[di + 2] = data[si + 2]
        dest[di + 3] = data[si + 3]
      }
    }
  }
  return out
}

export function rotateImage(
  source: PixelBuffer,
  angleDeg: number,
  interpolation: InterpolationMethod = 'bilinear',
  expandCanvas = false,
): PixelBuffer {
  const { width, height } = source
  const radians = (angleDeg * Math.PI) / 180
  const cos = Math.cos(radians)
  const sin = Math.sin(radians)
  const destWidth = expandCanvas
    ? Math.max(1, Math.ceil(Math.abs(width * cos) + Math.abs(height * sin) - 1e-9))
    : width
  const destHeight = expandCanvas
    ? Math.max(1, Math.ceil(Math.abs(width * sin) + Math.abs(height * cos) - 1e-9))
    : height
  const sourceCenterX = (width - 1) / 2
  const sourceCenterY = (height - 1) / 2
  const destCenterX = (destWidth - 1) / 2
  const destCenterY = (destHeight - 1) / 2
  const eps = 1e-9
  const out = createBuffer(destWidth, destHeight, 0)
  const dest = out.data

  for (let y = 0; y < destHeight; y++) {
    const dy = y - destCenterY
    for (let x = 0; x < destWidth; x++) {
      const dx = x - destCenterX
      const sx = cos * dx + sin * dy + sourceCenterX
      const sy = -sin * dx + cos * dy + sourceCenterY
      const di = (y * destWidth + x) * 4
      if (sx < -eps || sx > width - 1 + eps || sy < -eps || sy > height - 1 + eps) {
        dest[di] = 0
        dest[di + 1] = 0
        dest[di + 2] = 0
        dest[di + 3] = 255
        continue
      }
      const sample =
        interpolation === 'nearest'
          ? nearestSample(source, sx, sy)
          : bilinearSample(source, sx, sy)
      dest[di] = clampByte(sample[0])
      dest[di + 1] = clampByte(sample[1])
      dest[di + 2] = clampByte(sample[2])
      dest[di + 3] = clampByte(sample[3])
    }
  }
  return out
}

export function scaleImage(
  source: PixelBuffer,
  scaleX: number,
  scaleY: number,
  interpolation: InterpolationMethod = 'bilinear',
): PixelBuffer {
  const safeScaleX = Number.isFinite(scaleX) && scaleX > 0 ? scaleX : 1
  const safeScaleY = Number.isFinite(scaleY) && scaleY > 0 ? scaleY : 1
  const destWidth = Math.max(1, Math.round(source.width * safeScaleX))
  const destHeight = Math.max(1, Math.round(source.height * safeScaleY))
  const ratioX = source.width / destWidth
  const ratioY = source.height / destHeight
  const out = createBuffer(destWidth, destHeight, 0)
  const dest = out.data

  for (let y = 0; y < destHeight; y++) {
    const sy = (y + 0.5) * ratioY - 0.5
    for (let x = 0; x < destWidth; x++) {
      const sx = (x + 0.5) * ratioX - 0.5
      const sample =
        interpolation === 'nearest'
          ? nearestSample(source, sx, sy)
          : bilinearSample(source, sx, sy)
      const di = (y * destWidth + x) * 4
      dest[di] = clampByte(sample[0])
      dest[di + 1] = clampByte(sample[1])
      dest[di + 2] = clampByte(sample[2])
      dest[di + 3] = clampByte(sample[3])
    }
  }
  return out
}

export function flipImage(
  source: PixelBuffer,
  direction: FlipDirection = 'horizontal',
): PixelBuffer {
  const { width, height, data } = source
  const out = createBuffer(width, height, 0)
  const dest = out.data
  for (let y = 0; y < height; y++) {
    const sy = direction === 'vertical' || direction === 'both' ? height - 1 - y : y
    for (let x = 0; x < width; x++) {
      const sx =
        direction === 'horizontal' || direction === 'both' ? width - 1 - x : x
      const si = (sy * width + sx) * 4
      const di = (y * width + x) * 4
      dest[di] = data[si]
      dest[di + 1] = data[si + 1]
      dest[di + 2] = data[si + 2]
      dest[di + 3] = data[si + 3]
    }
  }
  return out
}
