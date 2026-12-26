import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import InvoiceConfirmPrintModal from './invoice-confirm-print-modal.vue'

vi.mock('@/services/api/printer-config-service.js', () => ({
  fetchPrinterList: vi.fn().mockResolvedValue({ status: 'offline', printers: [] }),
  PRINT_BRIDGE_BASE_URL: 'http://localhost'
}))

vi.mock('@/services/helper/print/bill-layout-store.js', () => ({
  getBillLayout: vi.fn().mockResolvedValue(null)
}))

vi.mock('@/services/helper/print/vat-layout-store.js', () => ({
  getVatLayout: vi.fn().mockResolvedValue(null)
}))

vi.mock('@/axios/axios-helper.js', () => ({
  default: {
    jewelry: {
      get: vi.fn().mockResolvedValue({ data: [] }),
      post: vi.fn().mockResolvedValue({ data: [] })
    }
  }
}))

const ITEMS = [7500, 7500, 8300].map((appraisalPrice) => ({ appraisalPrice, discountPercent: 0, qty: 1 }))
const INCL = { invoiceNumber: 'INV-1', vatIncluded: true, vatPercent: 0, currencyRate: 1, currencyUnit: 'THB' }

async function open(invoiceData = INCL, invoiceGrandTotal = 23300.01) {
  const wrapper = shallowMount(InvoiceConfirmPrintModal, {
    global: {
      plugins: [createPinia()],
      mocks: { $t: (key) => key },
      stubs: { DrawerGeneric: { template: '<div><slot name="content" /></div>' } }
    },
    props: { isShowModal: false, invoiceData, invoiceItems: ITEMS, invoiceGrandTotal }
  })
  await wrapper.setProps({ isShowModal: true })
  const vm = wrapper.vm.$.proxy
  vm.paperSize = 'a4'
  await wrapper.vm.$nextTick()
  return { wrapper, vm }
}

describe('InvoiceConfirmPrintModal - ตัวเลือก VAT ใบ A4', () => {
  it('ใบ vatIncluded เริ่มที่ −VAT 7% ล็อก % ต่อหน่วย ไม่เตือน', async () => {
    const { vm } = await open()
    expect(vm.a4PriceOptions).toEqual({ unitPriceMode: 'subVat', unitVatPercent: 7, showVat: true, summaryVatPercent: 7 })
    expect(vm.isA4UnitVatLocked).toBe(true)
    expect(vm.a4DocumentTotal).toBe(23300.01)
    expect(vm.a4TotalMismatch).toBe(false)
  })

  it('เลือกราคาป้ายปิด VAT ท้ายใบ กลับ −VAT เปิดคืน', async () => {
    const { vm } = await open()
    vm.onA4PriceModeChange('tag')
    expect(vm.a4PriceOptions.showVat).toBe(false)
    expect(vm.a4DocumentTotal).toBe(23300)
    expect(vm.a4TotalMismatch).toBe(false)
    vm.onA4PriceModeChange('subVat')
    expect(vm.a4PriceOptions.showVat).toBe(true)
  })

  it('ผู้ใช้กด VAT เองแล้ว ไม่เปลี่ยนให้ และยอด 24931 ขึ้นเตือน', async () => {
    const { vm } = await open()
    vm.onA4ShowVatToggle(true)
    vm.onA4PriceModeChange('tag')
    expect(vm.a4PriceOptions.showVat).toBe(true)
    expect(vm.a4DocumentTotal).toBe(24931)
    expect(vm.a4TotalMismatch).toBe(true)
  })

  it('เปิดใหม่หรือเปลี่ยนใบ reset ค่า', async () => {
    const { wrapper, vm } = await open()
    vm.onA4PriceModeChange('tag')
    await wrapper.setProps({ isShowModal: false })
    await wrapper.setProps({ isShowModal: true })
    expect(vm.a4PriceOptions.unitPriceMode).toBe('subVat')
    vm.onA4PriceModeChange('tag')
    await wrapper.setProps({ invoiceData: { ...INCL, invoiceNumber: 'INV-2', vatIncluded: false, vatPercent: 7 } })
    expect(vm.a4PriceOptions).toMatchObject({ unitPriceMode: 'tag', showVat: true, summaryVatPercent: 7 })
  })

  it('printData ส่ง a4PriceOptions เฉพาะ A4 ที่ไม่ใช่วัตถุดิบ และไม่ปนกับค่าของบิล', async () => {
    const { vm } = await open()
    const data = vm.buildPrintData()
    expect(data.a4PriceOptions).toEqual(vm.a4PriceOptions)
    expect(vm.billElementFlags.unitPriceMode).toBe('tag')
    vm.paperSize = 'bill'
    expect(vm.buildPrintData().a4PriceOptions).toBeUndefined()
    const material = await open({ ...INCL, invoiceType: 'MATERIAL' })
    expect(material.vm.buildPrintData().a4PriceOptions).toBeUndefined()
  })

  it('% ไม่ถูกต้องในช่องที่เห็นและแก้ได้ บล็อกเฉพาะ A4 และไม่ยิง auto-preview', async () => {
    const { wrapper, vm } = await open()
    vm.onA4PriceModeChange('addVat')
    vm.onA4ShowVatToggle(true)
    for (const bad of ['', '-1', '101']) {
      vm.a4PriceOptions.unitVatPercent = bad
      expect(vm.a4UnitVatError).toBe('view.sale.invoiceDetail.taxVatPercentInvalid')
      expect(vm.validatePrintData()).toBe(false)
    }
    vi.useFakeTimers()
    await wrapper.setProps({ isPreviewOpen: true })
    vm.scheduleAutoPreview()
    vi.advanceTimersByTime(300)
    expect(wrapper.emitted('preview-print')).toBeUndefined()
    vi.useRealTimers()

    vm.onA4PriceModeChange('tag')
    expect(vm.hasVatError).toBe(false)
    vm.a4PriceOptions.summaryVatPercent = ''
    expect(vm.hasVatError).toBe(true)
    vm.paperSize = 'bill'
    expect(vm.hasVatError).toBe(false)
  })

  it('ใบ vatIncluded + −VAT + ปิด VAT มีปุ่มเปิด VAT ท้ายบิล', async () => {
    const { wrapper, vm } = await open(INCL, 23300.01)
    vm.onA4ShowVatToggle(false)
    await wrapper.vm.$nextTick()
    const labels = wrapper.findAllComponents({ name: 'ButtonGeneric' }).map((b) => b.props('label'))
    expect(labels).toContain('view.sale.invoiceDetail.billShowFooterVat')
  })

  it('% ผิด ไม่โชว์คำเตือนยอดไม่ตรง', async () => {
    const { vm } = await open()
    vm.onA4ShowVatToggle(true)
    vm.a4PriceOptions.summaryVatPercent = '101'
    expect(vm.hasA4VatError).toBe(true)
    expect(vm.a4TotalMismatch).toBe(false)
    vm.a4PriceOptions.summaryVatPercent = '20'
    expect(vm.a4TotalMismatch).toBe(true)
  })

  it('ประวัติ: log ใบ A4 ใหม่แสดง VAT ส่วน log เก่าเหมือนเดิม', async () => {
    const { vm } = await open()
    const p = 'view.sale.invoiceDetail.'
    expect(vm.getPriceModeLabel(JSON.stringify({ unitPriceMode: 'tag', showVat: false, printedTotal: 23300 }))).toBe(`${p}priceModeTag · ${p}a4LogNoVat`)
    expect(vm.getPriceModeLabel(JSON.stringify({ unitPriceMode: 'subVat', showVat: true, summaryVatPercent: 7, printedTotal: 1 }))).toBe(`${p}priceModeSubVat · ${p}a4LogVat`)
    expect(vm.getPriceModeLabel(JSON.stringify({ unitPriceMode: 'tag', showVat: true }))).toBe(`${p}priceModeTag`)
    expect(vm.getPriceModeLabel(JSON.stringify({ template: 'standard' }))).toBe('')
  })
})
