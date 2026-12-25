import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/stores/modules/api/sale/certificate-store.js', () => ({
  useCertificateApiStore: () => ({ fetchCustomerBrand: vi.fn(), fetchList: vi.fn() })
}))
vi.mock('@/stores/modules/api/stock/product-api.js', () => ({
  usrStockProductApiStore: () => ({ fetchDataGet: vi.fn() })
}))
vi.mock('@/config/azure-storage-config.js', () => ({ getAzureBlobAsBase64: vi.fn() }))

import CertificatePrintModal from './certificate-print-modal.vue'
import DrawerGeneric from '@/components/generic/DrawerGeneric.vue'

describe('CertificatePrintModal drawer', () => {
  it('ความกว้าง drawer เว้นที่ให้หน้าตัวอย่าง (820px ถึง 920px)', () => {
    const wrapper = shallowMount(CertificatePrintModal, {
      global: { mocks: { $t: (key) => key } },
      props: { isShowModal: false, invoiceData: {}, invoiceItems: [] }
    })
    expect(wrapper.findComponent(DrawerGeneric).props('width')).toBe(
      'min(920px, max(820px, calc(100vw - 900px)))'
    )
  })
})
