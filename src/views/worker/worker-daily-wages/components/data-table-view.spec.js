import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import PrimeVue from 'primevue/config'

import DataTableView from './data-table-view.vue'

// โหมด gold loss: id = ProductionPlanId ใบงานเดียวมีหลายแถว จึงซ้ำได้
const row = (id, no, qty) => ({
  id,
  isGoldLoss: true,
  productNumber: `P${no}`,
  goldQtySend: qty,
  goldWeightSend: 10,
  goldWeightCheck: 9,
  lossPercent: 1,
  goldLossPrice: 100
})
const items = [row(1, 1, 5), row(1, 2, 2), row(2, 3, 6), row(1, 4, 1), row(3, 5, 4), row(2, 6, 3)]

describe('worker-daily-wages data-table-view sort', () => {
  it('เรียงแล้วกลับทิศ แถวไม่หาย ไม่ซ้ำ และ filtered-items ของใบพิมพ์คงเดิม', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const w = mount(DataTableView, {
      props: { items, wageTypeFilter: 'goldLoss' },
      global: { plugins: [PrimeVue], mocks: { $t: (k) => k } }
    })
    await flushPromises()

    const shown = () =>
      w.findAll('.p-datatable-tbody > tr').map((tr) => tr.text().match(/P\d/)?.[0])
    const header = w
      .findAll('th[data-p-sortable-column="true"]')
      .find((th) => th.text().includes('colGoldQtySend'))
    const clickSort = async () => {
      await header.find('.p-column-header-content').trigger('click')
      await flushPromises()
    }
    const printed = () => w.emitted('filtered-items').at(-1)[0]
    const before = JSON.stringify(printed())

    expect(shown()).toEqual(['P1', 'P2', 'P3', 'P4', 'P5', 'P6'])
    await clickSort()
    expect(shown()).toEqual(['P4', 'P2', 'P6', 'P5', 'P1', 'P3'])
    await clickSort()
    expect(shown()).toEqual(['P3', 'P1', 'P5', 'P6', 'P2', 'P4'])
    await clickSort()
    expect(shown()).toEqual(['P1', 'P2', 'P3', 'P4', 'P5', 'P6'])

    expect(JSON.stringify(printed())).toBe(before)
    expect(printed().some((r) => '_rowKey' in r)).toBe(false)
    warn.mockRestore()
    // ตาราง PrimeVue mount จริง ช้าเกินค่าเริ่มต้นเมื่อรันทั้งชุด
  }, 20000)
})
