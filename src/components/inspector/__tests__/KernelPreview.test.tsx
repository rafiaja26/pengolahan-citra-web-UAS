import { renderToString } from 'react-dom/server'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  resetWorkbench,
  setActiveOperation,
  setParam,
} from '../../../store/useWorkbenchStore'
import { KernelPreview } from '../KernelPreview'

function renderKernel(): string {
  return renderToString(<KernelPreview />)
}

function countCells(html: string): number {
  return (html.match(/data-kernel-cell=""/g) ?? []).length
}

function countSign(html: string, sign: 'positive' | 'negative' | 'zero'): number {
  return (html.match(new RegExp(`data-weight-sign="${sign}"`, 'g')) ?? []).length
}

describe('KernelPreview Modul E', () => {
  beforeEach(() => {
    resetWorkbench()
  })

  it('menampilkan matriks Gaussian 3×3 default beserta total bobot dan sifat filter', () => {
    const html = renderKernel()
    expect(html).toContain('Matriks Kernel')
    expect(html).toContain('3×3')
    expect(html).toContain('Low-Pass Filter')
    expect(html).toContain('Gaussian · σ = 1.00')
    expect(html).toContain('Total Bobot Kernel')
    expect(html).toContain('Σw = 1.0000')
    expect(html).toContain('Smoothing')
    expect(html).toContain('0.2042')
    expect(html).toContain('0.1238')
    expect(html).toContain('0.0751')
    expect(countCells(html)).toBe(9)
    expect(countSign(html, 'positive')).toBe(9)
    expect(countSign(html, 'negative')).toBe(0)
  })

  it('mengikuti ukuran kernel 5×5 dan 7×7 dari parameter aktif', () => {
    setParam('size', 5)
    let html = renderKernel()
    expect(html).toContain('5×5')
    expect(countCells(html)).toBe(25)
    expect(html).toContain('Σw = 1.0000')

    setActiveOperation('gaussian')
    setParam('size', 7)
    html = renderKernel()
    expect(html).toContain('7×7')
    expect(countCells(html)).toBe(49)
    expect(html).toContain('Σw = 1.0000')
  })

  it('menampilkan Mean dan Box sebagai smoothing dengan bobot seragam', () => {
    setActiveOperation('mean')
    let html = renderKernel()
    expect(html).toContain('Low-Pass Filter · Mean')
    expect(html).toContain('Smoothing')
    expect(html).toContain('0.1111')
    expect(html).toContain('Σw = 1.0000')

    setActiveOperation('box')
    setParam('size', 5)
    html = renderKernel()
    expect(html).toContain('Low-Pass Filter · Box')
    expect(html).toContain('Smoothing')
    expect(html).toContain('5×5')
    expect(html).toContain('0.04')
    expect(html).toContain('Σw = 1.0000')
  })

  it('menampilkan High-Pass Sharpening untuk Laplacian-4, Laplacian-8, dan Unsharp Boost', () => {
    setActiveOperation('highpass')
    let html = renderKernel()
    expect(html).toContain('High-Pass Filter · Laplacian-4')
    expect(html).toContain('Sharpening')
    expect(html).toContain('Σw = 1.0000')
    expect(countCells(html)).toBe(9)
    expect(countSign(html, 'positive')).toBe(1)
    expect(countSign(html, 'negative')).toBe(4)
    expect(countSign(html, 'zero')).toBe(4)

    setParam('variant', 'laplacian-8')
    html = renderKernel()
    expect(html).toContain('High-Pass Filter · Laplacian-8')
    expect(html).toContain('>9<')
    expect(html).toContain('>-1<')
    expect(html).toContain('Sharpening')
    expect(countSign(html, 'positive')).toBe(1)
    expect(countSign(html, 'negative')).toBe(8)

    setParam('variant', 'unsharp-boost')
    setParam('strength', 1.5)
    html = renderKernel()
    expect(html).toContain('High-Pass Filter · Unsharp Boost · s = 1.50')
    expect(html).toContain('2.1937')
    expect(html).toContain('-0.1127')
    expect(html).toContain('Sharpening')
    expect(html).toContain('Σw = 1.0000')
  })

  it('tidak merender apa pun untuk operasi non-spasial', () => {
    setActiveOperation('grayscale')
    expect(renderKernel()).toBe('')
  })
})
