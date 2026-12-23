import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import App from '../App'
import { getWorkbenchState } from '../store/useWorkbenchStore'

describe('workbench render smoke', () => {
  it('mengisi state awal dengan preset bawaan dan hasil operasi default', () => {
    const state = getWorkbenchState()
    expect(state.sourceImage).not.toBeNull()
    expect(state.secondaryImage).not.toBeNull()
    expect(state.resultImage).not.toBeNull()
    expect(state.activeOperation).toBe('gaussian')
    expect(state.processingTimeMs).not.toBeNull()
    expect(state.processingTimeMs ?? -1).toBeGreaterThanOrEqual(0)
    expect(state.viewMode).toBe('split')
    expect(state.zoomFit).toBe(true)
    expect(state.splitPosition).toBe(0.5)
    expect(state.hoverPixel).toBeNull()
  })

  it('merender kerangka 3-pane dan indikator workbench tanpa error', () => {
    const html = renderToString(<App />)
    expect(html).toContain('NPM 2517051031')
    expect(html).toContain('Penapisan Spasial')
    expect(html).toContain('aria-label="Area kanvas citra"')
    expect(html).toContain('Low-Pass · Gaussian')
    expect(html).toContain('Kontrol')
    expect(html).toContain('Teori &amp; Rumus')
    expect(html).toContain('Citra Ber-Noise')
    expect(html).toContain('Split')
    expect(html).toContain('Berdampingan')
    expect(html).toContain('Export PNG')
    expect(html).toContain('Bandingkan Asli vs Hasil')
    expect(html).toContain('Matriks Kernel')
    expect(html).toContain('Low-Pass Filter · Gaussian')
    expect(html).toContain('Σw = 1.0000')
  })
})
