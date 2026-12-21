import { describe, it, expect } from 'vitest'
import { mergeAddedItems, mergeRemovedItems, restoreRemovedRow } from './merge-items.js'

describe('mergeAddedItems', () => {
  it('server new row + local edited price -> keeps all ids and edited price', () => {
    const local = [{ id: 1, itemNo: 1, stockNumber: 'A', unitPrice: 999, description: 'edited' }]
    const server = [
      { id: 1, itemNo: 1, stockNumber: 'A', unitPrice: 10, description: 'db' },
      { id: 2, itemNo: 2, stockNumber: 'B', unitPrice: 20, description: 'new' }
    ]
    const merged = mergeAddedItems(local, server)
    expect(merged.map((m) => m.id)).toEqual([1, 2])
    expect(merged[0].unitPrice).toBe(999)
    expect(merged[0].description).toBe('edited')
    expect(merged[1].unitPrice).toBe(20)
    expect(merged.map((m) => m.itemNo)).toEqual([1, 2])
  })

  it('does not duplicate ids that appear twice in server list', () => {
    const merged = mergeAddedItems([], [{ id: 5 }, { id: 5 }])
    expect(merged).toHaveLength(1)
  })

  it('handles missing server items', () => {
    expect(mergeAddedItems([{ id: 1 }], undefined)).toHaveLength(1)
  })
})

describe('mergeRemovedItems', () => {
  it('drops removed ids, keeps local edits, renumbers', () => {
    const local = [
      { id: 1, itemNo: 1, unitPrice: 5 },
      { id: 2, itemNo: 2, unitPrice: 777 },
      { id: 3, itemNo: 3, unitPrice: 9 }
    ]
    const merged = mergeRemovedItems(local, [1])
    expect(merged.map((m) => m.id)).toEqual([2, 3])
    expect(merged[0].unitPrice).toBe(777)
    expect(merged.map((m) => m.itemNo)).toEqual([1, 2])
  })
})

describe('restoreRemovedRow', () => {
  it('puts the re-added row back at its index with edited fields', () => {
    const items = [{ id: 1 }, { id: 3 }, { id: 9, unitPrice: 10, description: 'db' }]
    const out = restoreRemovedRow(items, 9, { unitPrice: 555, description: 'mine', qty: 2, parcelNo: 3 }, 1)
    expect(out.map((o) => o.id)).toEqual([1, 9, 3])
    expect(out[1]).toMatchObject({ unitPrice: 555, description: 'mine', qty: 2, parcelNo: 3 })
    expect(out.map((o) => o.itemNo)).toEqual([1, 2, 3])
  })
})
