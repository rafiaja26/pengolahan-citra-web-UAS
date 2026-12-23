import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createBuffer } from '../../engine/mathUtils'
import {
  clearHover,
  getWorkbenchState,
  loadSecondaryPreset,
  loadSourcePreset,
  resetWorkbench,
  setActiveOperation,
  setHoverAt,
  setParam,
  setSecondaryImage,
  setSourceImage,
  setSplitPosition,
  setViewMode,
  setZoom,
  zoomTo100,
  zoomToFit,
} from '../useWorkbenchStore'

function makeBuffer(width: number, height: number, value: number) {
  const buffer = createBuffer(width, height)
  for (let i = 0; i < buffer.data.length; i += 4) {
    buffer.data[i] = value
    buffer.data[i + 1] = value
    buffer.data[i + 2] = value
    buffer.data[i + 3] = 255
  }
  return buffer
}

describe('useWorkbenchStore', () => {
  beforeEach(() => {
    vi.useRealTimers()
    resetWorkbench()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('menyediakan state awal lengkap dengan citra A, citra B, dan hasil default', () => {
    const state = getWorkbenchState()
    expect(state.sourceImage?.width).toBe(640)
    expect(state.sourceImage?.height).toBe(480)
    expect(state.sourcePresetId).toBe('noisy')
    expect(state.secondaryPresetId).toBe('geometric-mask')
    expect(state.activeOperation).toBe('gaussian')
    expect(state.params).toEqual({
      size: 3,
      sigma: 1,
      borderMode: 'clamp',
    })
    expect(state.resultImage).not.toBeNull()
    expect(state.processingTimeMs).toBeTypeOf('number')
    expect(state.viewMode).toBe('split')
    expect(state.zoom).toBe(1)
    expect(state.zoomFit).toBe(true)
    expect(state.splitPosition).toBe(0.5)
    expect(state.hoverPixel).toBeNull()
  })

  it('mengganti operasi aktif, memuat parameter default, dan menghitung ulang hasil', () => {
    const previous = getWorkbenchState().resultImage
    setActiveOperation('arithmetic')
    const state = getWorkbenchState()
    expect(state.activeOperation).toBe('arithmetic')
    expect(state.params).toEqual({
      op: 'add',
      operandType: 'image',
      value: 50,
      absDiff: false,
    })
    expect(state.resultImage).not.toBe(previous)
    expect(state.resultImage).not.toBeNull()

    setActiveOperation('operasi-tidak-ada')
    expect(getWorkbenchState().activeOperation).toBe('arithmetic')
  })

  it('menunda komputasi parameter dengan debounce ringan lalu memperbarui waktu proses', () => {
    vi.useFakeTimers()
    const before = getWorkbenchState()
    setParam('size', 5)
    const afterParam = getWorkbenchState()
    expect(afterParam.params.size).toBe(5)
    expect(afterParam.resultImage).toBe(before.resultImage)
    expect(afterParam.processingTimeMs).toBe(before.processingTimeMs)

    vi.advanceTimersByTime(30)
    const afterCompute = getWorkbenchState()
    expect(afterCompute.resultImage).not.toBe(before.resultImage)
    expect(afterCompute.resultImage).not.toBeNull()
    expect(afterCompute.processingTimeMs).toBeTypeOf('number')

    const unchanged = getWorkbenchState().resultImage
    setParam('size', 5)
    vi.advanceTimersByTime(30)
    expect(getWorkbenchState().resultImage).toBe(unchanged)
  })

  it('memperbarui hover pixel untuk koordinat valid dan membersihkannya', () => {
    setHoverAt(12, 8)
    const hover = getWorkbenchState().hoverPixel
    expect(hover).not.toBeNull()
    expect(hover?.x).toBe(12)
    expect(hover?.y).toBe(8)
    expect(hover?.original).toHaveLength(3)
    expect(hover?.result).toHaveLength(3)

    clearHover()
    expect(getWorkbenchState().hoverPixel).toBeNull()

    setHoverAt(10, 10)
    setHoverAt(-1, -1)
    expect(getWorkbenchState().hoverPixel).toBeNull()
  })

  it('mengatur mode tampilan, zoom, dan posisi split dengan batas aman', () => {
    setViewMode('side-by-side')
    expect(getWorkbenchState().viewMode).toBe('side-by-side')
    setViewMode('result')
    expect(getWorkbenchState().viewMode).toBe('result')

    setZoom(2.5)
    expect(getWorkbenchState().zoom).toBe(2.5)
    expect(getWorkbenchState().zoomFit).toBe(false)
    setZoom(999)
    expect(getWorkbenchState().zoom).toBe(8)
    setZoom(-5)
    expect(getWorkbenchState().zoom).toBe(0.1)
    zoomToFit()
    expect(getWorkbenchState().zoomFit).toBe(true)
    zoomTo100()
    expect(getWorkbenchState().zoom).toBe(1)
    expect(getWorkbenchState().zoomFit).toBe(false)

    setSplitPosition(0.25)
    expect(getWorkbenchState().splitPosition).toBe(0.25)
    setSplitPosition(3)
    expect(getWorkbenchState().splitPosition).toBe(1)
    setSplitPosition(-3)
    expect(getWorkbenchState().splitPosition).toBe(0)
  })

  it('memuat preset, citra unggahan, dan citra B baru', () => {
    loadSourcePreset('low-contrast')
    let state = getWorkbenchState()
    expect(state.sourcePresetId).toBe('low-contrast')
    expect(state.sourceName).toBe('Kontras Rendah')
    expect(state.resultImage).not.toBeNull()

    const uploaded = makeBuffer(32, 24, 120)
    setSourceImage(uploaded, 'unggahan.png')
    state = getWorkbenchState()
    expect(state.sourceImage).toBe(uploaded)
    expect(state.sourcePresetId).toBeNull()
    expect(state.sourceName).toBe('unggahan.png')
    expect(state.resultImage?.width).toBe(32)

    loadSecondaryPreset('edges-texture')
    state = getWorkbenchState()
    expect(state.secondaryPresetId).toBe('edges-texture')
    expect(state.secondaryName).toBe('Pola Tepi & Tekstur')

    const secondaryUpload = makeBuffer(16, 16, 20)
    setSecondaryImage(secondaryUpload, 'referensi.png')
    state = getWorkbenchState()
    expect(state.secondaryImage).toBe(secondaryUpload)
    expect(state.secondaryPresetId).toBeNull()
    expect(state.secondaryName).toBe('referensi.png')
  })

  it('mengatur ulang seluruh workbench ke kondisi awal', () => {
    setActiveOperation('highpass')
    setViewMode('result')
    setZoom(3)
    setSplitPosition(0.2)
    setParam('variant', 'laplacian-8')

    resetWorkbench()
    const state = getWorkbenchState()
    expect(state.activeOperation).toBe('gaussian')
    expect(state.viewMode).toBe('split')
    expect(state.zoom).toBe(1)
    expect(state.zoomFit).toBe(true)
    expect(state.splitPosition).toBe(0.5)
    expect(state.params.size).toBe(3)
    expect(state.sourcePresetId).toBe('noisy')
    expect(state.resultImage).not.toBeNull()
  })
})
