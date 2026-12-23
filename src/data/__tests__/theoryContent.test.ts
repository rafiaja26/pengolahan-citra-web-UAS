import { describe, expect, it } from 'vitest'
import { MODULE_GROUPS } from '../operations'
import {
  getActiveTheoryVariant,
  getTheoryContent,
  SPATIAL_FREQUENCY_DEEP_DIVE,
  THEORY_CONTENT,
  THEORY_ENTRY_COUNT,
} from '../theoryContent'

describe('theoryContent — kelengkapan materi 22 sub-operasi', () => {
  it('mencakup seluruh 19 operasi aktif ditambah 3 sub-operasi Thresholding', () => {
    const operationIds = MODULE_GROUPS.flatMap((group) =>
      group.items.map((item) => item.id),
    )
    expect(operationIds).toHaveLength(19)
    for (const id of operationIds) {
      expect(THEORY_CONTENT[id], `teori untuk ${id}`).toBeDefined()
    }
    expect(THEORY_CONTENT['thresholding-global']).toBeDefined()
    expect(THEORY_CONTENT['thresholding-otsu']).toBeDefined()
    expect(THEORY_CONTENT['thresholding-adaptive']).toBeDefined()
    expect(THEORY_ENTRY_COUNT).toBe(22)
  })

  it('setiap entri memuat definisi, rumus, langkah metode, dan poin analisis yang lengkap', () => {
    for (const [key, entry] of Object.entries(THEORY_CONTENT)) {
      expect(entry.operationId, key).toBeTruthy()
      expect(['A', 'B', 'C', 'D', 'E']).toContain(entry.moduleCode)
      expect(entry.title.length, key).toBeGreaterThan(6)
      expect(entry.definition.length, key).toBeGreaterThan(60)
      expect(entry.formulas.length, key).toBeGreaterThanOrEqual(1)
      for (const formula of entry.formulas) {
        expect(formula.label.trim().length, key).toBeGreaterThan(0)
        expect(formula.expression.trim().length, key).toBeGreaterThan(0)
      }
      expect(entry.steps.length, key).toBeGreaterThanOrEqual(3)
      for (const step of entry.steps) {
        expect(step.trim().length, key).toBeGreaterThan(15)
      }
      expect(entry.analysis.length, key).toBeGreaterThanOrEqual(3)
      for (const point of entry.analysis) {
        expect(point.trim().length, key).toBeGreaterThan(20)
      }
    }
  })

  it('memilih sub-operasi Thresholding sesuai parameter aktif', () => {
    expect(getTheoryContent('thresholding')?.operationId).toBe('thresholding-global')
    expect(
      getTheoryContent('thresholding', { method: 'global' })?.operationId,
    ).toBe('thresholding-global')
    expect(getTheoryContent('thresholding', { method: 'otsu' })?.operationId).toBe(
      'thresholding-otsu',
    )
    expect(
      getTheoryContent('thresholding', { method: 'adaptive' })?.operationId,
    ).toBe('thresholding-adaptive')
    expect(THEORY_CONTENT.thresholding.operationId).toBe('thresholding')
    expect(getTheoryContent('tidak-ada')).toBeNull()
  })

  it('mengembalikan varian metode aktif berdasarkan parameter operasi', () => {
    const grayscale = getTheoryContent('grayscale')
    expect(grayscale).not.toBeNull()
    if (!grayscale) return
    expect(getActiveTheoryVariant(grayscale, { method: 'average' })?.id).toBe(
      'grayscale-average',
    )
    expect(getActiveTheoryVariant(grayscale, { method: 'lightness' })?.id).toBe(
      'grayscale-lightness',
    )
    expect(getActiveTheoryVariant(grayscale, { method: 'luminance' })?.id).toBe(
      'grayscale-luminance',
    )
    expect(getActiveTheoryVariant(grayscale, {})).toBeNull()

    const highpass = getTheoryContent('highpass')
    expect(highpass).not.toBeNull()
    if (!highpass) return
    expect(
      getActiveTheoryVariant(highpass, { variant: 'unsharp-boost' })?.id,
    ).toBe('highpass-unsharp-boost')
    expect(
      getActiveTheoryVariant(highpass, { variant: 'laplacian-8' })?.id,
    ).toBe('highpass-laplacian-8')

    const adaptive = getTheoryContent('thresholding', { method: 'adaptive' })
    expect(adaptive).not.toBeNull()
    if (!adaptive) return
    expect(
      getActiveTheoryVariant(adaptive, { adaptiveMethod: 'gaussian' })?.id,
    ).toBe('adaptive-gaussian')
  })
})

describe('theoryContent — penjelasan ekstra Modul E (Penapisan Spasial)', () => {
  it('seluruh operasi Modul E memiliki bagian tambahan khusus', () => {
    for (const id of ['gaussian', 'mean', 'box', 'highpass']) {
      const entry = THEORY_CONTENT[id]
      expect(entry.moduleCode).toBe('E')
      expect(entry.extraSections?.length ?? 0).toBeGreaterThanOrEqual(1)
    }
  })

  it('menyediakan perbandingan frekuensi spasial Gaussian vs Mean/Box vs High-Pass', () => {
    expect(SPATIAL_FREQUENCY_DEEP_DIVE.comparison).toHaveLength(3)
    const names = SPATIAL_FREQUENCY_DEEP_DIVE.comparison.map((row) => row.name)
    expect(names[0]).toContain('Gaussian')
    expect(names[1]).toContain('Mean / Box')
    expect(names[2]).toContain('High-Pass')
    for (const row of SPATIAL_FREQUENCY_DEEP_DIVE.comparison) {
      expect(row.frequency.length).toBeGreaterThan(30)
      expect(row.edges.length).toBeGreaterThan(30)
      expect(row.noise.length).toBeGreaterThan(30)
      expect(row.usage.length).toBeGreaterThan(30)
    }
    expect(SPATIAL_FREQUENCY_DEEP_DIVE.frequencyBehavior.length).toBeGreaterThanOrEqual(4)
    expect(SPATIAL_FREQUENCY_DEEP_DIVE.edgeAndNoise.length).toBeGreaterThanOrEqual(4)
    expect(SPATIAL_FREQUENCY_DEEP_DIVE.practicalRules.length).toBeGreaterThanOrEqual(3)
  })
})
