import { describe, it, expect, vi } from 'vitest'

import dataTablePaging from './useDataTablePaging.js'

const createContext = () => ({ ...dataTablePaging.data(), fetchData: vi.fn(), ...dataTablePaging.methods })

describe('useDataTablePaging', () => {
  it('เรียงแล้ว skip = 0 แม้ event ส่งตำแหน่งหน้าเดิมมา', () => {
    const ctx = createContext()
    ctx.handlePageChange({ first: 20, rows: 10 })
    ctx.handleSortChange({ first: 20, rows: 10, multiSortMeta: [{ field: 'name', order: -1 }] })

    expect(ctx.skip).toBe(0)
    expect(ctx.sort).toEqual([{ field: 'name', dir: 'desc' }])
    expect(ctx.fetchData).toHaveBeenCalledTimes(2)
  })

  it('ไม่มี multiSortMeta ก็ไม่พัง', () => {
    const ctx = createContext()
    ctx.handleSortChange({ first: 0, rows: 10 })

    expect(ctx.sort).toEqual([])
  })
})
