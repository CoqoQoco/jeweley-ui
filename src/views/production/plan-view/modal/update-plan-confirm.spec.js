import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'

import UpdatePlanConfirm from './update-plan-confirm.vue'

const mountConfirm = (preview) =>
  shallowMount(UpdatePlanConfirm, {
    props: { preview, masters: { productType: { key: 'code', options: [{ code: 'R', description: 'R: ring' }] } } },
    global: { mocks: { $t: (key) => key.replace('view.production.planView.editHeader.', '') } }
  })

describe('update-plan-confirm', () => {
  it('แปล code เป็นชื่อ และชิ้นเดียวแสดงได้ทั้งเปลี่ยนและไม่เปลี่ยน', () => {
    const vm = mountConfirm({
      changes: [{ field: 'productType', oldValue: 'R', newValue: 'P' }],
      stocks: [
        {
          stockNumber: 'DK1',
          isChanged: true,
          changedFields: ['gold'],
          keptFields: ['moldDesign'],
          reason: 'มีการจองอยู่',
          reasonCode: 'RESERVED'
        }
      ]
    }).vm

    expect(vm.changeRows[0]).toMatchObject({ oldValue: 'R: ring', newValue: 'P' })
    expect(vm.stockRows[0]).toMatchObject({
      changed: 'stockChanged',
      kept: 'stockKept',
      reason: 'มีการจองอยู่',
      reservedNote: 'reservedNote'
    })
    expect(vm.notes).toEqual(['priceNote', 'productTypeNote'])
  })

  it('เตือนเรื่องยกเลิกจองเฉพาะ reasonCode RESERVED', () => {
    const vm = mountConfirm({
      changes: [],
      stocks: [
        { stockNumber: 'DK1', keptFields: ['gold'], reason: 'มีการจองอยู่', reasonCode: 'SOLD' },
        { stockNumber: 'DK2', keptFields: ['gold'], reason: 'x', reasonCode: null }
      ]
    }).vm

    expect(vm.stockRows.map((row) => row.reservedNote)).toEqual(['', ''])
  })

  it('field เพิ่ม: สีวัตถุดิบเดิม รูปตามแม่พิมพ์ และ warnings', () => {
    const vm = mountConfirm({
      changes: [{ field: 'mold' }, { field: 'productQty' }],
      stocks: [{ stockNumber: 'DK1', isChanged: true, changedFields: ['mold'], keptFields: [] }],
      materialColorMismatchStockNumbers: ['DK1'],
      warnings: ['w1']
    }).vm

    expect(vm.notes).toEqual(['priceNote', 'qtyNote', 'moldImageNote', 'materialColorNote: DK1', 'w1'])
  })
})
