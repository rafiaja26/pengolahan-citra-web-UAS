export type ModuleCode = 'A' | 'B' | 'C' | 'D' | 'E'

export interface OperationItem {
  id: string
  label: string
}

export interface ModuleGroup {
  code: ModuleCode
  title: string
  featured?: boolean
  note?: string
  items: OperationItem[]
}

export const MODULE_GROUPS: ModuleGroup[] = [
  {
    code: 'A',
    title: 'Konversi Warna',
    items: [
      { id: 'grayscale', label: 'RGB → Grayscale' },
      { id: 'binary', label: 'RGB → Biner' },
      { id: 'hsv', label: 'RGB → HSV' },
      { id: 'ycbcr', label: 'RGB → YCbCr' },
    ],
  },
  {
    code: 'B',
    title: 'Operasi Piksel',
    items: [
      { id: 'arithmetic', label: 'Aritmetika' },
      { id: 'logic', label: 'Logika' },
      { id: 'intensity', label: 'Intensitas' },
      { id: 'thresholding', label: 'Thresholding' },
    ],
  },
  {
    code: 'C',
    title: 'Histogram',
    items: [
      { id: 'histogram', label: 'Histogram & Normalisasi' },
      { id: 'histogram-stretching', label: 'Histogram Stretching' },
      { id: 'histogram-matching', label: 'Histogram Matching' },
    ],
  },
  {
    code: 'D',
    title: 'Transformasi Geometri',
    items: [
      { id: 'translate', label: 'Translasi' },
      { id: 'rotate', label: 'Rotasi' },
      { id: 'scale', label: 'Scaling' },
      { id: 'flip', label: 'Flipping' },
    ],
  },
  {
    code: 'E',
    title: 'Penapisan Spasial',
    featured: true,
    note: 'NPM 2517051031 · Digit 1',
    items: [
      { id: 'gaussian', label: 'Low-Pass · Gaussian' },
      { id: 'mean', label: 'Low-Pass · Mean' },
      { id: 'box', label: 'Low-Pass · Box' },
      { id: 'highpass', label: 'High-Pass Sharpening' },
    ],
  },
]

export const DEFAULT_OPERATION_ID = 'gaussian'

export const OPERATION_COUNT = MODULE_GROUPS.reduce(
  (total, group) => total + group.items.length,
  0,
)

export interface OperationContext {
  operation: OperationItem
  module: ModuleGroup
}

export function findOperation(id: string): OperationContext | null {
  for (const module of MODULE_GROUPS) {
    const operation = module.items.find((item) => item.id === id)
    if (operation) {
      return { operation, module }
    }
  }
  return null
}
