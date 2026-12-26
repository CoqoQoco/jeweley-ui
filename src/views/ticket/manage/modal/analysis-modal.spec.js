import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PrimeVue from 'primevue/config'

import AnalysisModal from './analysis-modal.vue'
import { useTicketStore } from '@/stores/modules/api/ticket-store.js'

vi.mock('@/axios/axios-helper.js', () => ({ default: { jewelry: { post: vi.fn() } } }))

describe('AnalysisModal', () => {
  it('links ticket numbers in the latest analysis without loading documents', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useTicketStore()
    store.fetchTicketSummaries = vi.fn().mockResolvedValue([{ id: 7, ticketNo: 'TK202611200096', title: 't' }])
    store.fetchDocs = vi.fn()

    const wrapper = mount(AnalysisModal, {
      props: { isShow: true, ticket: { latestAnalysis: 'see TK202611200096' } },
      global: {
        plugins: [pinia, PrimeVue],
        mocks: { $t: (k) => k, $router: { resolve: ({ params }) => ({ href: `/ticket-manage/${params.id}` }) } },
        stubs: { modal: { template: '<div><slot name="content" /></div>' } }
      }
    })
    await flushPromises()
    expect(store.fetchTicketSummaries).toHaveBeenCalledWith(['TK202611200096'])
    expect(wrapper.find('a.ticket-link').attributes('href')).toBe('/ticket-manage/7')
    expect(store.fetchDocs).not.toHaveBeenCalled()
  })
})
