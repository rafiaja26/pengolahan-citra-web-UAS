import { renderToString } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computeImageStats } from '../../../engine/mathUtils'
import {
  getWorkbenchState,
  loadSourcePreset,
  resetWorkbench,
  setActiveOperation,
  setParam,
} from '../../../store/useWorkbenchStore'
import { HistogramPanel } from '../HistogramPanel'

function renderPanel(): string {
  return renderToString(<HistogramPanel />)
}

describe('HistogramPanel Modul C', () => {
  beforeEach(() => {
    vi.useRealTimers()
    resetWorkbench()
  })

  it('merender tab mode, toggle perbandingan, kanvas, dan tabel metrik', () => {
    const html = renderPanel()
    expect(html).toContain('Histogram')
    expect(html).toContain('Grayscale')
    expect(html).toContain('RGB')
    expect(html).toContain('Normalisasi p(rk)')
    expect(html).toContain('aria-label="Mode grafik Grayscale"')
    expect(html).toContain('aria-label="Mode grafik RGB"')
    expect(html).toContain('aria-label="Mode grafik Normalisasi p(rk)"')
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('aria-label="Bandingkan Asli vs Hasil"')
    expect(html).toContain('aria-checked="true"')
    expect(html).toContain('aria-label="Histogram citra asli dan hasil"')
    expect(html).toContain('width="560"')
    expect(html).toContain('height="236"')
    expect(html).toContain('N = 307.200 px')
    expect(html).toContain('>Asli<')
    expect(html).toContain('>Hasil<')
    expect(html).toContain('Mean (μ)')
    expect(html).toContain('Std Dev (σ)')
    expect(html).toContain('Min')
    expect(html).toContain('Max')
  })

  it('menghitung metrik Mean, Std Dev, Min, dan Max dari piksel asli dan hasil', () => {
    const state = getWorkbenchState()
    expect(state.sourceImage).not.toBeNull()
    expect(state.resultImage).not.toBeNull()
    const sourceStats = computeImageStats(state.sourceImage!).luminance
    const resultStats = computeImageStats(state.resultImage!).luminance
    const html = renderPanel()
    expect(html).toContain(sourceStats.mean.toFixed(2))
    expect(html).toContain(sourceStats.stdDev.toFixed(2))
    expect(html).toContain(String(sourceStats.min))
    expect(html).toContain(String(sourceStats.max))
    expect(html).toContain(resultStats.mean.toFixed(2))
    expect(html).toContain(resultStats.stdDev.toFixed(2))
    expect(html).toContain(String(resultStats.min))
    expect(html).toContain(String(resultStats.max))
  })

  it('memperbarui metrik hasil ketika Histogram Stretching diterapkan', () => {
    loadSourcePreset('low-contrast')
    setActiveOperation('histogram-stretching')
    let html = renderPanel()
    const initialResult = computeImageStats(
      getWorkbenchState().resultImage!,
    ).luminance
    expect(html).toContain(initialResult.mean.toFixed(2))

    vi.useFakeTimers()
    setParam('clipPercent', 2.5)
    vi.advanceTimersByTime(30)
    vi.useRealTimers()

    const updatedResult = computeImageStats(
      getWorkbenchState().resultImage!,
    ).luminance
    expect(updatedResult.mean.toFixed(2)).not.toBe(initialResult.mean.toFixed(2))
    html = renderPanel()
    expect(html).toContain(updatedResult.mean.toFixed(2))
    expect(html).toContain(updatedResult.stdDev.toFixed(2))
    expect(html).toContain(String(updatedResult.min))
    expect(html).toContain(String(updatedResult.max))
  })
})
