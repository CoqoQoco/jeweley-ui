import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/axios/axios-helper.js', () => ({ default: { jewelry: { post: vi.fn() } } }))

import api from '@/axios/axios-helper.js'
import StockSearchModal from './stock-search-modal.vue'

const mountModal = () =>
  mount(StockSearchModal, {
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

describe('stock-basket stock-search-modal payload', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    api.jewelry.post.mockReset()
    api.jewelry.post.mockResolvedValue({ data: [], total: 1 })
  })

  it('ส่ง productType เป็น array และไม่ส่ง productName / productionTypeSize / pieceStatus', async () => {
    const wrapper = mountModal()
    wrapper.vm.form = { ...wrapper.vm.form, productNameEn: ' Ring ', productType: ['R'], goldSize: ['18K'] }
    await wrapper.vm.onSearch()

    const [url, body] = api.jewelry.post.mock.calls.at(-1)
    expect(url).toBe('StockProduct/List')
    expect(body.search.productNameEn).toBe('Ring')
    expect(body.search.productType).toEqual(['R'])
    expect(body.search.goldSize).toEqual(['18K'])
    expect('productName' in body.search).toBe(false)
    expect('productionTypeSize' in body.search).toBe(false)
    expect(body.search.pieceStatus).toBeNull()
  })

  it('ล้างฟอร์มแล้ว productType กลับเป็น array ว่าง', async () => {
    const wrapper = mountModal()
    wrapper.vm.form = { ...wrapper.vm.form, productType: ['R'] }
    await wrapper.vm.onClear()
    expect(api.jewelry.post.mock.calls.at(-1)[1].search.productType).toEqual([])
  })
})
