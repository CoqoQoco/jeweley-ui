import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/axios/axios-helper.js', () => ({ default: { jewelry: { post: vi.fn() } } }))

import api from '@/axios/axios-helper.js'
import SourcePickerModal from './source-picker-modal.vue'

const mountModal = (props = {}) =>
  mount(SourcePickerModal, {
    props: { isShow: false, ...props },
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

describe('stock convert source-picker-modal payload', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    api.jewelry.post.mockReset()
    api.jewelry.post.mockResolvedValue({ data: [{ stockNumber: 'A' }, { stockNumber: 'B' }], total: 2 })
  })

  it('ส่ง pieceStatus IN_STOCK พร้อม field ที่กรอก และคงการ exclude', async () => {
    const wrapper = mountModal({ excludeStockNumbers: ['A'] })
    wrapper.vm.form = { ...wrapper.vm.form, woText: '6911010', keyword: 'kw', locationCodes: ['L1'] }
    await wrapper.vm.fetchList()

    const body = api.jewelry.post.mock.calls.at(-1)[1]
    expect(body.search).toMatchObject({
      pieceStatus: 'IN_STOCK',
      woText: '6911010',
      woTextExact: true,
      keyword: 'kw',
      locationCodes: ['L1']
    })
    expect(wrapper.vm.dataList.map((i) => i.stockNumber)).toEqual(['B'])
  })

  it('ล้างฟอร์มแล้วยังส่ง IN_STOCK', async () => {
    const wrapper = mountModal()
    await wrapper.vm.onClear()
    expect(api.jewelry.post.mock.calls.at(-1)[1].search.pieceStatus).toBe('IN_STOCK')
  })
})
