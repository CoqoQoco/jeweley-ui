import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'

import DataTableView from './data-table-view.vue'

const fetchListMaster = vi.fn()

vi.mock('@/stores/modules/api/master-store.js', () => ({
  useMasterApiStore: () => ({ fetchListMaster })
}))

enableAutoUnmount(afterEach)

const rows = Array.from({ length: 2 }, (_, i) => ({ code: `G${i}` }))

const mountView = () =>
  mount(DataTableView, {
    props: { modelForm: {} },
    global: {
      plugins: [PrimeVue],
      mocks: { $t: (k) => k },
      stubs: { modalUpd: true, ButtonGeneric: true }
    }
  })

const activePage = (w) => w.find('.p-paginator-page.p-highlight').text()
const lastRequest = () => fetchListMaster.mock.calls.at(-1)[0]

const goToPage3 = async (w) => {
  for (let i = 0; i < 2; i++) {
    await w.find('.p-paginator-next').trigger('click')
    await flushPromises()
  }
  expect(lastRequest().skip).toBe(20)
  expect(activePage(w)).toBe('3')
}

describe('master gem data-table-view', () => {
  beforeEach(() => {
    fetchListMaster.mockReset()
    fetchListMaster.mockResolvedValue({ data: rows, total: 50 })
  })

  it('ค้นหาใหม่จากหน้า 3 ส่ง skip 0 และแถบกลับหน้า 1', async () => {
    const w = mountView()
    await w.setProps({ modelForm: { text: null } })
    await flushPromises()
    await goToPage3(w)

    await w.setProps({ modelForm: { text: 'ruby' } })
    await flushPromises()

    expect(lastRequest().skip).toBe(0)
    expect(activePage(w)).toBe('1')
  })

  it('โหลดซ้ำหลังบันทึกยังอยู่หน้าเดิม', async () => {
    const w = mountView()
    await w.setProps({ modelForm: { text: null } })
    await flushPromises()
    await goToPage3(w)

    w.vm.closeModal('fetch')
    await flushPromises()

    expect(lastRequest().skip).toBe(20)
    expect(activePage(w)).toBe('3')
  })
})
