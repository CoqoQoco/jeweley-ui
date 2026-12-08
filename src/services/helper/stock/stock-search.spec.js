import { describe, it, expect } from 'vitest'

import { STOCK_SEARCH_FIELDS, createStockSearchForm, countActiveFilters, shouldShowWoExactHint } from './stock-search.js'
import { buildSearchParam } from '@/stores/modules/api/stock/product-api.js'

describe('createStockSearchForm', () => {
  it('woTextExact default true และ array ไม่ใช้ร่วมกัน', () => {
    const a = createStockSearchForm()
    expect(a.woTextExact).toBe(true)
    a.materials.push('X')
    expect(createStockSearchForm().materials).toEqual([])
    expect(createStockSearchForm({ lastMoveBy: null }).lastMoveBy).toBeNull()
  })

  it('มี receiptNumber / keyword เป็น null และ registry มี field ทั้งสอง', () => {
    const f = createStockSearchForm()
    expect(f.receiptNumber).toBeNull()
    expect(f.keyword).toBeNull()
    expect(STOCK_SEARCH_FIELDS.receiptNumber.type).toBe('input')
    expect(STOCK_SEARCH_FIELDS.keyword.type).toBe('input')
  })
})

describe('countActiveFilters', () => {
  const keys = ['woText', 'mold', 'productType', 'hasCostDetail', 'priceRange', 'materials']

  it('ฟอร์มเริ่มต้นไม่นับอะไร (woTextExact ไม่นับ)', () => {
    expect(countActiveFilters(createStockSearchForm(), keys)).toBe(0)
  })

  it('นับตามชนิดค่า', () => {
    const form = createStockSearchForm({
      woText: '6911010',
      productType: ['R'],
      hasCostDetail: false,
      priceMin: 0
    })
    expect(countActiveFilters(form, keys)).toBe(4)
  })

  it('นับเฉพาะ keys ที่ส่งมา', () => {
    expect(countActiveFilters(createStockSearchForm({ mold: 'CN' }), ['woText'])).toBe(0)
  })
})

describe('buildSearchParam', () => {
  it('trim ค่า string และไม่เปลี่ยนตัวพิมพ์', () => {
    const p = buildSearchParam(createStockSearchForm({ mold: ' cn-24 ', productNumber: ' r08x ' }))
    expect(p.mold).toBe('cn-24')
    expect(p.productNumber).toBe('r08x')
  })

  it('ส่ง woTextExact เฉพาะเมื่อมี woText', () => {
    expect(buildSearchParam(createStockSearchForm()).woTextExact).toBeUndefined()
    expect(buildSearchParam(createStockSearchForm({ woText: '   ' })).woTextExact).toBeUndefined()
    const p = buildSearchParam(createStockSearchForm({ woText: ' 6911010 ' }))
    expect(p.woText).toBe('6911010')
    expect(p.woTextExact).toBe(true)
    expect(buildSearchParam(createStockSearchForm({ woText: '6911010', woTextExact: false })).woTextExact).toBe(false)
  })

  it('materialMatch any -> materialMatchAll false, all -> true, ไม่มี materials -> undefined', () => {
    expect(buildSearchParam(createStockSearchForm({ materials: ['A', 'B'], materialMatch: 'any' })).materialMatchAll).toBe(false)
    expect(buildSearchParam(createStockSearchForm({ materials: ['A', 'B'] })).materialMatchAll).toBe(true)
    const none = buildSearchParam(createStockSearchForm())
    expect(none.materialMatchAll).toBeUndefined()
    expect(none.materialMatch).toBeUndefined()
  })
})

describe('shouldShowWoExactHint', () => {
  const form = createStockSearchForm({ woText: '6911010' })

  it('แสดงเมื่อ response สำเร็จ total 0 + woText + ตรงตัว', () => {
    expect(shouldShowWoExactHint(form, { data: [], total: 0 })).toBe(true)
  })

  it('ไม่แสดงเมื่อ error (res ว่าง) / มีผล / ไม่ตรงตัว / ไม่มี woText', () => {
    expect(shouldShowWoExactHint(form, undefined)).toBe(false)
    expect(shouldShowWoExactHint(form, { data: [{}], total: 1 })).toBe(false)
    expect(shouldShowWoExactHint({ ...form, woTextExact: false }, { total: 0 })).toBe(false)
    expect(shouldShowWoExactHint(createStockSearchForm(), { total: 0 })).toBe(false)
    expect(shouldShowWoExactHint({ ...form, pieces: [{ stockNumber: 'A' }] }, { total: 0 })).toBe(false)
    expect(shouldShowWoExactHint({ ...form, woText: '  ' }, { total: 0 })).toBe(false)
  })
})
