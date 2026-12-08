import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/axios/axios-helper.js', () => ({ default: { jewelry: { post: vi.fn() } } }))
vi.mock('@/composables/useConfirmSubmit.js', () => ({
  confirmThenSubmit: (_msg, _title, fn) => fn()
}))
vi.mock('@/services/alert/sweetAlerts.js', () => ({ warning: vi.fn(), success: vi.fn() }))

import api from '@/axios/axios-helper.js'
import StockPickerView from './stock-picker-view.vue'

const mountModal = () =>
  mount(StockPickerView, {
    props: { isShow: false, running: 'EX1' },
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

const callsTo = (url) => api.jewelry.post.mock.calls.filter((c) => c[0] === url)

describe('export-shipment stock-picker-view payload', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    api.jewelry.post.mockReset()
    api.jewelry.post.mockImplementation(async (url) =>
      url === 'ExportShipment/AddItems' ? { added: 2, items: [] } : { data: [], total: 2 }
    )
  })

  const fill = (wrapper) => {
    wrapper.vm.form = {
      ...wrapper.vm.form,
      stockNumberOrigin: ' A0211 ',
      productNumber: 'R08',
      productType: ['R'],
      gold: ['YG'],
      goldSize: ['18K'],
      locationCodes: ['L1'],
      receiptNumber: 'RC1',
      keyword: 'kw'
    }
  }

  it('ค้นรายการส่ง pieceStatus IN_STOCK พร้อมทุก field ที่กรอก', async () => {
    const wrapper = mountModal()
    fill(wrapper)
    await wrapper.vm.fetchList()
    const body = callsTo('StockProduct/List').at(-1)[1]
    expect(body.search).toMatchObject({
      stockNumberOrigin: 'A0211',
      productNumber: 'R08',
      productType: ['R'],
      gold: ['YG'],
      goldSize: ['18K'],
      locationCodes: ['L1'],
      receiptNumber: 'RC1',
      keyword: 'kw',
      pieceStatus: 'IN_STOCK'
    })
  })

  it('add-all ส่ง search (ครบทุก field + IN_STOCK) และ stockNumbers ว่าง', async () => {
    const wrapper = mountModal()
    fill(wrapper)
    await wrapper.vm.fetchList()
    wrapper.vm.onAddAllByFilter()
    await flushPromises()

    const payload = callsTo('ExportShipment/AddItems').at(-1)[1]
    expect(payload.running).toBe('EX1')
    expect(payload.stockNumbers).toEqual([])
    expect(payload.filter).toMatchObject({
      locationCodes: ['L1'],
      productType: ['R'],
      productionType: ['YG'],
      productionTypeSize: ['18K'],
      receiptNumber: 'RC1',
      keyword: 'kw'
    })
    expect(payload.search).toMatchObject({
      stockNumberOrigin: 'A0211',
      productNumber: 'R08',
      productType: ['R'],
      locationCodes: ['L1'],
      receiptNumber: 'RC1',
      keyword: 'kw',
      pieceStatus: 'IN_STOCK'
    })
  })

  it('แก้ฟอร์มโดยไม่กดค้นหา add-all ยังใช้เงื่อนไขของการค้นครั้งล่าสุด', async () => {
    const wrapper = mountModal()
    fill(wrapper)
    await wrapper.vm.onSearch()
    wrapper.vm.form = { ...wrapper.vm.form, productNumber: 'CHANGED', productType: [] }
    wrapper.vm.onAddAllByFilter()
    await flushPromises()

    const payload = callsTo('ExportShipment/AddItems').at(-1)[1]
    expect(payload.search.productNumber).toBe('R08')
    expect(payload.search.productType).toEqual(['R'])
    expect(payload.filter.productType).toEqual(['R'])
  })

  it('ล้างฟอร์มแล้ว IN_STOCK ยังอยู่ในคำขอ (ไม่ได้เก็บใน form)', async () => {
    const wrapper = mountModal()
    fill(wrapper)
    await wrapper.vm.onClear()
    expect(wrapper.vm.form.pieceStatus).toBeNull()
    expect(callsTo('StockProduct/List').at(-1)[1].search.pieceStatus).toBe('IN_STOCK')

    wrapper.vm.onAddAllByFilter()
    await flushPromises()
    expect(callsTo('ExportShipment/AddItems').at(-1)[1].search.pieceStatus).toBe('IN_STOCK')
  })
})
