import { describe, expect, it } from 'vitest'
import {
  DEFAULT_OPERATION_ID,
  MODULE_GROUPS,
  OPERATION_COUNT,
  findOperation,
} from '../operations'

describe('struktur modul operations', () => {
  it('memuat lima modul A sampai E secara berurutan', () => {
    expect(MODULE_GROUPS.map((group) => group.code)).toEqual(['A', 'B', 'C', 'D', 'E'])
  })

  it('menandai Modul E sebagai fitur pilihan NPM 1', () => {
    const featured = MODULE_GROUPS.filter((group) => group.featured)
    expect(featured).toHaveLength(1)
    expect(featured[0]?.code).toBe('E')
    expect(featured[0]?.title).toBe('Penapisan Spasial')
  })

  it('memiliki 19 operasi dengan id unik', () => {
    const ids = MODULE_GROUPS.flatMap((group) => group.items.map((item) => item.id))
    expect(OPERATION_COUNT).toBe(19)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('menemukan operasi default Gaussian pada Modul E', () => {
    const context = findOperation(DEFAULT_OPERATION_ID)
    expect(context?.module.code).toBe('E')
    expect(context?.operation.label).toContain('Gaussian')
    expect(findOperation('tidak-ada')).toBeNull()
  })
})
