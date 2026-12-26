import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PrimeVue from 'primevue/config'

vi.mock('@/axios/axios-helper.js', () => ({ default: { jewelry: { get: vi.fn(), post: vi.fn() } } }))

import api from '@/axios/axios-helper.js'
import CustomerSelectModal from './customer-select-modal.vue'

const customers = Array.from({ length: 25 }, (_, i) => ({
  customerCode: `C${String(i + 1).padStart(2, '0')}`,
  customerName: `Customer ${i + 1}`,
  invoiceCount: i
}))

describe('customer-select-modal paging', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    api.jewelry.get.mockReset()
    api.jewelry.get.mockResolvedValue(customers)
  })

  it('เปลี่ยนหน้าได้ และค้นขณะอยู่หน้า 2 กลับหน้า 1', async () => {
    const w = mount(CustomerSelectModal, {
      props: { showModal: false },
      global: {
        plugins: [createPinia(), PrimeVue],
        mocks: { $t: (k) => k },
        stubs: { modal: { template: '<div><slot name="content" /></div>' } }
      }
    })
    await w.setProps({ showModal: true })
    await flushPromises()

    const firstCell = () => w.find('.p-datatable-tbody tr td').text()
    expect(w.findAll('.p-datatable-tbody tr')).toHaveLength(10)
    await w.find('.p-paginator-next').trigger('click')
    expect(w.vm.first).toBe(10)
    expect(firstCell()).toBe('C11')

    w.vm.searchText = 'Customer 2'
    await flushPromises()
    expect(w.vm.first).toBe(0)
    expect(firstCell()).toBe('C02')
  })

  it('กดเรียงขณะอยู่หน้า 2 กลับหน้า 1', async () => {
    const w = mount(CustomerSelectModal, {
      props: { showModal: false },
      global: {
        plugins: [createPinia(), PrimeVue],
        mocks: { $t: (k) => k },
        stubs: { modal: { template: '<div><slot name="content" /></div>' } }
      }
    })
    await w.setProps({ showModal: true })
    await flushPromises()

    await w.find('.p-paginator-next').trigger('click')
    expect(w.vm.first).toBe(10)
    await w.find('th[data-p-sortable-column="true"] .p-column-header-content').trigger('click')
    await flushPromises()

    expect(w.vm.first).toBe(0)
    expect(w.find('.p-paginator-page.p-highlight').text()).toBe('1')
    expect(w.find('.p-datatable-tbody tr td').text()).toBe('C01')
  })
})
