import type { PixelBuffer } from '../types'

export type Rgb = [number, number, number]

export function bufferFromRgb(rows: Rgb[][], alpha = 255): PixelBuffer {
  const height = rows.length
  const width = rows[0]?.length ?? 0
  const data = new Uint8ClampedArray(width * height * 4)
  let i = 0
  for (const row of rows) {
    for (const [r, g, b] of row) {
      data[i] = r
      data[i + 1] = g
      data[i + 2] = b
      data[i + 3] = alpha
      i += 4
    }
  }
  return { width, height, data }
}

export function bufferFromGray(rows: number[][]): PixelBuffer {
  return bufferFromRgb(rows.map((row) => row.map((value) => [value, value, value] as Rgb)))
}

export function grayRows(buffer: PixelBuffer): number[][] {
  const rows: number[][] = []
  for (let y = 0; y < buffer.height; y++) {
    const row: number[] = []
    for (let x = 0; x < buffer.width; x++) {
      row.push(buffer.data[(y * buffer.width + x) * 4])
    }
    rows.push(row)
  }
  return rows
}
