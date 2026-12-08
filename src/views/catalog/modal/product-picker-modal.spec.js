import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/axios/axios-helper.js', () => ({ default: { jewelry: { post: vi.fn() } } }))

import api from '@/axios/axios-helper.js'
import ProductPickerModal from './product-picker-modal.vue'

const mountModal = () =>
  mount(ProductPickerModal, {
    props: { isShow: false, catalogId: 1 },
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

describe('catalog product-picker-modal payload', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    api.jewelry.post.mockReset()
    api.jewelry.post.mockResolvedValue({ data: [], total: 0 })
  })

  it('ส่ง productNameEn / productNameTh แยกกัน และไม่ส่ง productName', async () => {
    const wrapper = mountModal()
    wrapper.vm.form = {
      ...wrapper.vm.form,
      productNumber: 'R01',
      productNameEn: 'Ring',
      productNameTh: 'แหวน',
      mold: 'CN-1',
      productType: ['R']
    }
    wrapper.vm.onSearch()
    await Promise.resolve()

    const body = api.jewelry.post.mock.calls.at(-1)[1]
    expect(body.search).toMatchObject({
      productNumber: 'R01',
      productNameEn: 'Ring',
      productNameTh: 'แหวน',
      mold: 'CN-1',
      productType: ['R']
    })
    expect('productName' in body.search).toBe(false)
  })
})
