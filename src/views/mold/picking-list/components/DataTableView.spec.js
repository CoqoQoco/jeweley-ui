import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'

import DataTableView from './DataTableView.vue'
import api from '@/axios/axios-helper.js'

vi.mock('@/axios/axios-helper.js', () => ({ default: { jewelry: { post: vi.fn() } } }))

enableAutoUnmount(afterEach)

const rows = Array.from({ length: 2 }, (_, i) => ({ id: i, running: `R${i}` }))

const mountView = () =>
  mount(DataTableView, {
    props: { modelForm: {} },
    global: {
      plugins: [PrimeVue],
      mocks: { $t: (k) => k },
      stubs: { modalReturn: true }
    }
  })

const lastRequest = () => api.jewelry.post.mock.calls.at(-1)[1]

const goToPage3 = async (w) => {
  for (let i = 0; i < 2; i++) {
    await w.find('.p-paginator-next').trigger('click')
    await flushPromises()
  }
  expect(lastRequest().skip).toBe(20)
}

const barFirst = (w) => w.findComponent({ name: 'Paginator' }).vm.d_first

describe('mold picking-list DataTableView', () => {
  beforeEach(() => {
    api.jewelry.post.mockReset()
    api.jewelry.post.mockResolvedValue({ data: rows, total: 50 })
  })

  it('เรียงจากหน้า 3 ส่ง skip 0 และแถบกลับหน้า 1 ทั้งสองรอบ', { timeout: 20000 }, async () => {
    const w = mountView()
    await flushPromises()
    const sortHeader = () => w.find('th[data-p-sortable-column="true"] .p-column-header-content')

    for (let round = 0; round < 2; round++) {
      await goToPage3(w)
      await sortHeader().trigger('click')
      await flushPromises()

      expect(lastRequest().skip).toBe(0)
      expect(barFirst(w)).toBe(0)
    }
  })

  it('ค้นหาใหม่จากหน้า 3 ส่ง skip 0 และแถบกลับหน้า 1', async () => {
    const w = mountView()
    await flushPromises()
    await goToPage3(w)
    expect(barFirst(w)).toBe(20)

    await w.setProps({ modelForm: { text: 'M1' } })
    await flushPromises()

    expect(lastRequest().skip).toBe(0)
    expect(barFirst(w)).toBe(0)
  })
})
