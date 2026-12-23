import { renderToString } from 'react-dom/server'
import { beforeEach, describe, expect, it } from 'vitest'
import { findOperation, MODULE_GROUPS } from '../../../data/operations'
import {
  resetWorkbench,
  setActiveOperation,
  setParam,
} from '../../../store/useWorkbenchStore'
import { RightInspector } from '../RightInspector'
import { TheoryPanel } from '../TheoryPanel'

function renderTheory(): string {
  return renderToString(<TheoryPanel />)
}

describe('TheoryPanel — Konten Teori & Rumus', () => {
  beforeEach(() => {
    resetWorkbench()
  })

  it('menampilkan teori Gaussian lengkap dengan analisis frekuensi Modul E', () => {
    const html = renderTheory()
    expect(html).toContain('Definisi Singkat')
    expect(html).toContain('Rumus Matematis')
    expect(html).toContain('Langkah Metode')
    expect(html).toContain('Poin Analisis')
    expect(html).toContain('Low-Pass · Gaussian Filter')
    expect(html).toContain('g(x, y)')
    expect(html).toContain('Analisis Domain Frekuensi Spasial (Modul E)')
    expect(html).toContain('Perbandingan Karakteristik')
    expect(html).toContain('Low-Pass · Mean / Box')
    expect(html).toContain('High-Pass Sharpening · Laplacian &amp; Unsharp')
    expect(html).toContain('Perilaku Frekuensi Spasial')
    expect(html).toContain('Pengaruh pada Tepi dan Derau')
    expect(html).toContain('Aturan Praktis Pemilihan Filter')
    expect(html).toContain('Catatan Khusus Gaussian')
  })

  it('menyorot varian High-Pass aktif sesuai parameter', () => {
    setActiveOperation('highpass')
    setParam('variant', 'unsharp-boost')
    const html = renderTheory()
    expect(html).toContain('High-Pass Sharpening')
    expect(html).toContain('Varian Metode')
    expect(html).toContain('Unsharp Boost')
    expect(html).toContain('Laplacian-8')
    expect((html.match(/data-theory-variant-active="true"/g) ?? []).length).toBe(1)
    expect(html).toMatch(
      /data-theory-variant="highpass-unsharp-boost" data-theory-variant-active="true"/,
    )
    expect(html).toContain('−s·G')
  })

  it('mengikuti sub-operasi Thresholding sesuai metode aktif', () => {
    setActiveOperation('thresholding')
    let html = renderTheory()
    expect(html).toContain('Thresholding Global')
    expect(html).toContain('Auto Otsu')

    setParam('method', 'adaptive')
    setParam('adaptiveMethod', 'gaussian')
    html = renderTheory()
    expect(html).toContain('Adaptive Thresholding (Local Mean / Gaussian)')
    expect(html).toContain('Gaussian lokal')
    expect(html).toMatch(
      /data-theory-variant="adaptive-gaussian" data-theory-variant-active="true"/,
    )
    expect(html).not.toContain('Analisis Domain Frekuensi Spasial')
  })

  it('menampilkan teori aktif untuk seluruh 19 operasi tanpa teks kosong', () => {
    const ids = MODULE_GROUPS.flatMap((group) =>
      group.items.map((item) => item.id),
    )
    for (const id of ids) {
      setActiveOperation(id)
      const html = renderTheory()
      expect(html, id).toContain('Definisi Singkat')
      expect(html, id).toContain('Rumus Matematis')
      expect(html, id).toContain('Langkah Metode')
      expect(html, id).toContain('Poin Analisis')
      expect(html, id).not.toContain('Belum')
      expect(html, id).not.toContain('tidak ditemukan')
    }
  })

  it('terhubung ke tab Teori & Rumus di RightInspector', () => {
    const context = findOperation('gaussian')
    const theoryHtml = renderToString(
      <RightInspector context={context} initialTab="theory" />,
    )
    expect(theoryHtml).toContain('Teori &amp; Rumus')
    expect(theoryHtml).toContain('Analisis Domain Frekuensi Spasial (Modul E)')
    expect(theoryHtml).not.toContain('Parameter Operasi')
    expect(theoryHtml).not.toContain('Belum')

    const controlHtml = renderToString(<RightInspector context={context} />)
    expect(controlHtml).toContain('Parameter Operasi')
    expect(controlHtml).toContain('Keluaran &amp; Metrik')
  })
})
