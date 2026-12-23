import { renderToString } from 'react-dom/server'
import { beforeEach, describe, expect, it } from 'vitest'
import { findOperation, MODULE_GROUPS } from '../../../data/operations'
import {
  loadSecondaryPreset,
  resetWorkbench,
  setActiveOperation,
  setParam,
} from '../../../store/useWorkbenchStore'
import { RightInspector } from '../RightInspector'
import { ParameterControls } from '../ParameterControls'

function renderControls(): string {
  return renderToString(<ParameterControls />)
}

describe('ParameterControls Modul A, B, dan D', () => {
  beforeEach(() => {
    resetWorkbench()
  })

  it('menampilkan kontrol Modul A: Grayscale, Binary, HSV, dan YCbCr', () => {
    setActiveOperation('grayscale')
    let html = renderControls()
    expect(html).toContain('Metode Grayscale')
    expect(html).toContain('Luminance')
    expect(html).toContain('Average')
    expect(html).toContain('Lightness')
    expect(html).toContain('0.299R')

    setActiveOperation('binary')
    html = renderControls()
    expect(html).toContain('Ambang Threshold (T)')
    expect(html).toContain('aria-label="Threshold biner"')
    expect(html).toContain('aria-label="Threshold biner (input angka)"')

    setActiveOperation('hsv')
    html = renderControls()
    expect(html).toContain('Tampilan Kanal HSV')
    expect(html).toContain('Gabungan')
    expect(html).toContain('aria-label="Kanal Hue"')
    expect(html).toContain('H/360')

    setActiveOperation('ycbcr')
    html = renderControls()
    expect(html).toContain('Tampilan Kanal YCbCr')
    expect(html).toContain('aria-label="Kanal Cb"')
    expect(html).toContain('BT.601')
  })

  it('menampilkan kontrol Modul B: Aritmetika, Logika, Intensitas, Thresholding', () => {
    setActiveOperation('arithmetic')
    let html = renderControls()
    expect(html).toContain('Operasi Aritmetika')
    expect(html).toContain('aria-label="Penjumlahan"')
    expect(html).toContain('aria-label="Pengurangan"')
    expect(html).toContain('C = clamp(A + B)')

    setParam('operandType', 'scalar')
    setParam('op', 'subtract')
    setParam('absDiff', true)
    html = renderControls()
    expect(html).toContain('Nilai Skalar (k)')
    expect(html).toContain('Selisih Absolut |A - B|')
    expect(html).toContain('C = |A - k|')

    setActiveOperation('logic')
    html = renderControls()
    expect(html).toContain('Operasi Logika')
    expect(html).toContain('Bitwise 8-bit')
    expect(html).toContain('Biner')
    setParam('mode', 'binary')
    setParam('op', 'not')
    html = renderControls()
    expect(html).toContain('Ambang Biner (T)')
    expect(html).toContain('NOT hanya memakai Citra A')

    setActiveOperation('intensity')
    html = renderControls()
    expect(html).toContain('Jenis Operasi Intensitas')
    expect(html).toContain('Brightness')
    expect(html).toContain('Contrast')
    expect(html).toContain('Negative')
    setParam('op', 'negative')
    html = renderControls()
    expect(html).not.toContain('aria-label="Nilai brightness"')
    expect(html).toContain('tanpa parameter')

    setActiveOperation('thresholding')
    html = renderControls()
    expect(html).toContain('Ambang Global (T)')
    expect(html).toContain('Auto Otsu · T =')
    expect(html).toMatch(/Terapkan ambang Otsu T = \d+/)
    setParam('method', 'adaptive')
    html = renderControls()
    expect(html).toContain('Local Mean')
    expect(html).toContain('Gaussian')
    expect(html).toContain('Ukuran Blok (k ganjil)')
    expect(html).toContain('Konstanta (C)')
    expect(html).toContain('3–31')
  })

  it('menampilkan kontrol Modul D: Translasi, Rotasi, Scaling, Flipping', () => {
    setActiveOperation('translate')
    let html = renderControls()
    expect(html).toContain('Pergeseran X (dx)')
    expect(html).toContain('Pergeseran Y (dy)')

    setActiveOperation('rotate')
    html = renderControls()
    expect(html).toContain('Sudut Rotasi')
    expect(html).toContain('Nearest Neighbor')
    expect(html).toContain('Bilinear')
    expect(html).toContain('Perluas Kanvas (Expand)')

    setActiveOperation('scale')
    html = renderControls()
    expect(html).toContain('Skala X (scaleX)')
    expect(html).toContain('Skala Y (scaleY)')
    expect(html).toContain('Kunci Rasio Aspek')
    expect(html).toContain('bergerak bersama')
    expect(html).toContain('keluaran 800×600 px')

    setActiveOperation('flip')
    html = renderControls()
    expect(html).toContain('Arah Flipping')
    expect(html).toContain('Horizontal')
    expect(html).toContain('Vertikal')
    expect(html).toContain('Keduanya')
  })

  it('menyisipkan atau menyembunyikan slot Citra B sesuai mode operasi', () => {
    setActiveOperation('arithmetic')
    const context = findOperation('arithmetic')
    expect(context).not.toBeNull()
    if (!context) return

    let html = renderToString(<RightInspector context={context} />)
    expect(html).toContain('Citra B / Referensi')
    expect(html).toContain('Penjumlahan')

    setParam('operandType', 'scalar')
    html = renderToString(<RightInspector context={context} />)
    expect(html).not.toContain('Citra B / Referensi')
    expect(html).toContain('Nilai Skalar (k)')

    setActiveOperation('logic')
    setParam('op', 'not')
    const logicContext = findOperation('logic')
    if (!logicContext) return
    html = renderToString(<RightInspector context={logicContext} />)
    expect(html).not.toContain('Citra B / Referensi')

    setActiveOperation('histogram-matching')
    const matchingContext = findOperation('histogram-matching')
    if (!matchingContext) return
    html = renderToString(<RightInspector context={matchingContext} />)
    expect(html).toContain('Citra B / Referensi')
    expect(html).toContain('Preset Referensi Cepat')
  })

  it('menampilkan kontrol Modul C: Histogram, Stretching, dan Matching', () => {
    setActiveOperation('histogram')
    let html = renderControls()
    expect(html).toContain('p(rk) = nk / (M × N)')
    expect(html).toContain('tanpa mengubah piksel')

    setActiveOperation('histogram-stretching')
    html = renderControls()
    expect(html).toContain('Persentil Clipping')
    expect(html).toContain('aria-label="Persentil clipping histogram stretching"')
    expect(html).toContain('0–5%')
    setParam('clipPercent', 2.5)
    html = renderControls()
    expect(html).toContain('value="2.5"')

    setActiveOperation('histogram-matching')
    html = renderControls()
    expect(html).toContain('Preset Referensi Cepat')
    expect(html).toContain('aria-label="Preset referensi Kontras Rendah"')
    expect(html).toContain('aria-label="Preset referensi Pola Tepi &amp; Tekstur"')
    expect(html).toMatch(
      /aria-pressed="true"[^>]*aria-label="Preset referensi Mask Geometris"/,
    )
    loadSecondaryPreset('edges-texture')
    html = renderControls()
    expect(html).toMatch(
      /aria-pressed="true"[^>]*aria-label="Preset referensi Pola Tepi &amp; Tekstur"/,
    )
  })

  it('menampilkan kontrol Modul E: Gaussian, Mean, Box, dan High-Pass', () => {
    setActiveOperation('gaussian')
    let html = renderControls()
    expect(html).toContain('Ukuran Kernel (k × k)')
    expect(html).toContain('aria-label="Ukuran kernel 3×3"')
    expect(html).toContain('aria-label="Ukuran kernel 5×5"')
    expect(html).toContain('aria-label="Ukuran kernel 7×7"')
    expect(html).toContain('Sigma (σ)')
    expect(html).toContain('Mode Batas Tepi')
    expect(html).toContain('Edge-clamp')
    setParam('size', 7)
    setParam('sigma', 2.5)
    setParam('borderMode', 'zero')
    html = renderControls()
    expect(html).toContain('kernel 7×7')
    expect(html).toContain('Zero-padding')

    setActiveOperation('mean')
    html = renderControls()
    expect(html).toContain('w = 1 / k²')
    expect(html).toContain('Mean Filter')

    setActiveOperation('box')
    html = renderControls()
    expect(html).toContain('w = 1 / k²')
    expect(html).toContain('Box Filter')

    setActiveOperation('highpass')
    html = renderControls()
    expect(html).toContain('Kernel High-Pass')
    expect(html).toContain('aria-label="Kernel Laplacian-4"')
    expect(html).toContain('aria-label="Kernel Laplacian-8"')
    expect(html).toContain('aria-label="Kernel Unsharp Boost"')
    expect(html).not.toContain('aria-label="Kekuatan high-pass sharpening"')
    expect(html).toContain('Laplacian-4: [[0, −1, 0], [−1, 5, −1], [0, −1, 0]]')

    setParam('variant', 'unsharp-boost')
    setParam('strength', 2.2)
    html = renderControls()
    expect(html).toContain('Kekuatan Sharpening (s)')
    expect(html).toContain('aria-label="Kekuatan high-pass sharpening"')
    expect(html).toContain('Unsharp Boost: K = −s·G + (1 + s)·δ')
    expect(html).toContain('value="2.2"')
  })

  it('menampilkan kontrol untuk seluruh operasi terdaftar tanpa fallback', () => {
    const ids = MODULE_GROUPS.flatMap((group) =>
      group.items.map((item) => item.id),
    )
    expect(ids).toHaveLength(19)
    for (const id of ids) {
      setActiveOperation(id)
      const html = renderControls()
      expect(html).not.toContain('Kontrol numerik dan slider untuk operasi terpilih')
    }
  })
})
