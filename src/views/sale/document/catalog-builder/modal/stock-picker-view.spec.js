import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/axios/axios-helper.js', () => ({ default: { jewelry: { post: vi.fn() } } }))

import api from '@/axios/axios-helper.js'
import StockPickerView from './stock-picker-view.vue'

const mountModal = () =>
  mount(StockPickerView, {
    props: { isShow: false },
    global: {
      plugins: [createPinia()],
      mocks: { $t: (k) => k },
      stubs: {
        modal: { template: '<div><slot name="content" /></div>' },
        BaseDataTable: true,
        StockSearchFields: true
      }
    }
  })

describe('catalog-builder stock-picker-view payload', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    api.jewelry.post.mockReset()
    api.jewelry.post.mockResolvedValue({ data: [{ stockNumber: 'A' }], total: 1 })
  })

  it('ส่งผ่าน StockProduct/List ด้วย field แยกชื่อ EN/TH และ productType เป็น array', async () => {
    const wrapper = mountModal()
    wrapper.vm.form = { ...wrapper.vm.form, productNameEn: 'Ring', productNameTh: 'แหวน', productType: ['R'] }
    await wrapper.vm.onSearch()
    await flushPromises()

    const [url, body] = api.jewelry.post.mock.calls.at(-1)
    expect(url).toBe('StockProduct/List')
    expect(body.search).toMatchObject({ productNameEn: 'Ring', productNameTh: 'แหวน', productType: ['R'] })
    expect(wrapper.vm.total).toBe(1)
  })

  it('onSelect ยัง emit select พร้อม productNumber', () => {
    const wrapper = mountModal()
    wrapper.vm.onSelect({ productNumber: 'R01', productTypeName: 'Ring' })
    expect(wrapper.emitted('select')[0][0].productNumber).toBe('R01')
  })
})
