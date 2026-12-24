import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PrimeVue from 'primevue/config'

vi.mock('@/axios/axios-helper.js', () => ({ default: { jewelry: { post: vi.fn() } } }))
vi.mock('@/services/alert/sweetAlerts.js', () => ({ warning: vi.fn(), success: vi.fn() }))

import api from '@/axios/axios-helper.js'
import StockPickerView from './stock-picker-view.vue'

const data = Array.from({ length: 20 }, (_, i) => ({ stockNumber: `S${i}` }))
const lastBody = () => api.jewelry.post.mock.calls.filter((c) => c[0] === 'StockProduct/List').at(-1)[1]
const tieBreakers = [
  { field: 'stockNumber', dir: 'asc' },
  { field: 'productCode', dir: 'asc' }
]

describe('export-shipment stock-picker-view sort', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    api.jewelry.post.mockReset()
    api.jewelry.post.mockResolvedValue({ data, total: 45 })
  })

  it('ส่ง sort + คีย์ท้าย กลับหน้า 1 และล้างลูกศรเมื่อเปิดใหม่', async () => {
    const w = mount(StockPickerView, {
      props: { isShow: false, running: 'EX1' },
      global: {
        plugins: [createPinia(), PrimeVue],
        mocks: { $t: (k) => k },
        stubs: { modal: { template: '<div><slot name="content" /></div>' }, StockSearchFields: true }
      }
    })
    await w.setProps({ isShow: true })
    await flushPromises()
    expect(lastBody().sort).toEqual(tieBreakers)

    await w.find('.p-paginator-next').trigger('click')
    await flushPromises()
    expect(lastBody().skip).toBe(20)

    const header = () => w.findAll('th[data-p-sortable-column="true"]')[2]
    await header().find('.p-column-header-content').trigger('click')
    await flushPromises()
    expect(lastBody()).toMatchObject({
      skip: 0,
      sort: [{ field: 'productNumber', dir: 'asc' }, ...tieBreakers]
    })
    expect(w.find('.p-paginator-page.p-highlight').text()).toBe('1')
    expect(header().attributes('aria-sort')).toBe('ascending')

    await w.setProps({ isShow: false })
    await w.setProps({ isShow: true })
    await flushPromises()
    expect(lastBody().sort).toEqual(tieBreakers)
    expect(header().attributes('aria-sort')).toBe('none')
    // ตาราง PrimeVue 20 แถว mount จริง ช้าเกินค่าเริ่มต้นเมื่อรันทั้งชุด
  }, 20000)
})
