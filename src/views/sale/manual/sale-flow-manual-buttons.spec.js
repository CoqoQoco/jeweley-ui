import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import SaleOrderListSearch from '../saleorder-list/components/search-view.vue'
import SaleOrderSearch from '../sale-order/components/search-view.vue'
import InvoiceDetail from '../invoice-detail/index-view.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'

vi.mock('./sale-flow-manual-view.vue', () => ({
  default: { name: 'SaleFlowManualView', props: ['isShow', 'initialSection'], template: '<div />' }
}))

const Passthrough = { template: '<div><slot name="rightSlot" /><slot name="actions" /></div>' }

const pages = [
  ['sale order list', SaleOrderListSearch, 'order'],
  ['sale order', SaleOrderSearch, 'order'],
  ['invoice detail', InvoiceDetail, 'tax']
]

describe.each(pages)('manual button on %s', (_, page, section) => {
  it(`opens the manual at the ${section} section`, async () => {
    const wrapper = shallowMount(page, {
      global: {
        plugins: [createPinia()],
        mocks: { $t: (key) => key, $route: { params: {}, query: {} }, $router: { push: vi.fn() } },
        stubs: { pageTitle: Passthrough, PageHeaderGeneric: Passthrough }
      }
    })
    const manual = () => wrapper.findComponent({ name: 'SaleFlowManualView' })
    const button = wrapper
      .findAllComponents(ButtonGeneric)
      .find((b) => b.props('label') === 'view.sale.saleFlowManual.button')

    expect(manual().props('isShow')).toBe(false)
    expect(manual().props('initialSection')).toBe(section)

    button.vm.$emit('click')
    await wrapper.vm.$nextTick()

    expect(manual().props('isShow')).toBe(true)
  })
})
