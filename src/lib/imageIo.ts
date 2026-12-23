import type { PixelBuffer } from '../engine/types'

export const MAX_UPLOAD_DIMENSION = 1600
export const ACCEPTED_IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp'

const ACCEPTED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp'])
const ACCEPTED_EXTENSION = /\.(png|jpe?g|webp)$/i

export interface LoadedImage {
  buffer: PixelBuffer
  fileName: string
  originalWidth: number
  originalHeight: number
  downscaled: boolean
}

interface DecodedImage {
  source: CanvasImageSource
  width: number
  height: number
  cleanup: () => void
}

export function isAcceptedImageFile(file: File): boolean {
  if (file.type) return ACCEPTED_MIME_TYPES.has(file.type)
  return ACCEPTED_EXTENSION.test(file.name)
}

async function decodeImageFile(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file)
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      }
    } catch {
      // Fallback ke HTMLImageElement di bawah.
    }
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.decoding = 'async'
    const loaded = await new Promise<HTMLImageElement>((resolve, reject) => {
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error('Berkas citra tidak dapat didekode'))
      image.src = objectUrl
    })
    return {
      source: loaded,
      width: loaded.naturalWidth,
      height: loaded.naturalHeight,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    }
  } catch (error) {
    URL.revokeObjectURL(objectUrl)
    throw error
  }
}

export async function loadImageFile(file: File): Promise<LoadedImage> {
  if (!isAcceptedImageFile(file)) {
    throw new Error('Format tidak didukung. Gunakan PNG, JPG, atau WebP.')
  }

  const decoded = await decodeImageFile(file)
  try {
    if (decoded.width <= 0 || decoded.height <= 0) {
      throw new Error('Dimensi citra tidak valid')
    }
    const longest = Math.max(decoded.width, decoded.height)
    const scale = longest > MAX_UPLOAD_DIMENSION ? MAX_UPLOAD_DIMENSION / longest : 1
    const targetWidth = Math.max(1, Math.round(decoded.width * scale))
    const targetHeight = Math.max(1, Math.round(decoded.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetWidth
    canvas.height = targetHeight
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('Konteks kanvas 2D tidak tersedia')
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    context.drawImage(decoded.source, 0, 0, targetWidth, targetHeight)
    const imageData = context.getImageData(0, 0, targetWidth, targetHeight)

    return {
      buffer: {
        width: targetWidth,
        height: targetHeight,
        data: new Uint8ClampedArray(imageData.data),
      },
      fileName: file.name,
      originalWidth: decoded.width,
      originalHeight: decoded.height,
      downscaled: scale < 1,
    }
  } finally {
    decoded.cleanup()
  }
}

export function drawBufferToCanvas(
  canvas: HTMLCanvasElement,
  buffer: PixelBuffer,
): void {
  if (canvas.width !== buffer.width) canvas.width = buffer.width
  if (canvas.height !== buffer.height) canvas.height = buffer.height
  const context = canvas.getContext('2d')
  if (!context) return
  const pixels = new Uint8ClampedArray(buffer.data)
  context.putImageData(new ImageData(pixels, buffer.width, buffer.height), 0, 0)
}

export async function exportBufferAsPng(
  buffer: PixelBuffer,
  fileName: string,
): Promise<void> {
  const canvas = document.createElement('canvas')
  canvas.width = buffer.width
  canvas.height = buffer.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Konteks kanvas 2D tidak tersedia')
  context.putImageData(
    new ImageData(new Uint8ClampedArray(buffer.data), buffer.width, buffer.height),
    0,
    0,
  )
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/png')
  })
  if (!blob) throw new Error('Gagal mengekspor citra sebagai PNG')

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
