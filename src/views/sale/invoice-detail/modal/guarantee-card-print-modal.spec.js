import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/services/api/printer-config-service.js', () => ({
  fetchPrinterList: vi.fn().mockResolvedValue({ status: 'ok', printers: [{ label: 'ZC300', name: 'ZC300' }], detail: '' })
}))

import GuaranteeCardPrintModal from './guarantee-card-print-modal.vue'

function mountModal() {
  setActivePinia(createPinia())
  const wrapper = shallowMount(GuaranteeCardPrintModal, {
    global: { mocks: { $t: (key) => key } },
    props: { isShowModal: false, invoiceData: {}, invoiceItems: [] }
  })
  wrapper.vm.cards = [{ selected: true, stockNumber: 'A', gemRows: [] }]
  return wrapper
}

describe('GuaranteeCardPrintModal payload', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('ค่าเริ่มต้น = a4 ไม่มี printerName', () => {
    const payload = mountModal().vm.buildPayload()
    expect(payload.mode).toBe('a4')
    expect(payload.printerName).toBe('')
  })

  it('โหมดบัตร → payload มี mode=card + printerName', () => {
    const wrapper = mountModal()
    wrapper.vm.outputMode = 'card'
    wrapper.vm.printerName = 'ZC300'
    const payload = wrapper.vm.buildPayload()
    expect(payload.mode).toBe('card')
    expect(payload.printerName).toBe('ZC300')
  })

  it('โหมดบัตรไม่มีเครื่องพิมพ์ → ไม่ emit, ขึ้น error, drawer ไม่ปิด', () => {
    const wrapper = mountModal()
    wrapper.vm.outputMode = 'card'
    wrapper.vm.printerName = ''
    wrapper.vm.onDownload()
    expect(wrapper.emitted('confirm-print')).toBeFalsy()
    expect(wrapper.emitted('close-modal')).toBeFalsy()
    expect(wrapper.vm.printerError).not.toBe('')
  })

  it('โหมดบัตร → emit แล้วไม่ปิด drawer เอง (หน้ารายการปิดเมื่อเช็กผ่าน)', () => {
    const wrapper = mountModal()
    wrapper.vm.outputMode = 'card'
    wrapper.vm.printerName = 'ZC300'
    wrapper.vm.onDownload()
    expect(wrapper.emitted('confirm-print')).toBeTruthy()
    expect(wrapper.emitted('close-modal')).toBeFalsy()
  })

  it('โหมด A4 → emit แล้วปิด drawer', () => {
    const wrapper = mountModal()
    wrapper.vm.onDownload()
    expect(wrapper.emitted('close-modal')).toBeTruthy()
  })

  it('onDownload emit confirm-print พร้อม mode/printer', () => {
    const wrapper = mountModal()
    wrapper.vm.outputMode = 'card'
    wrapper.vm.printerName = 'ZC300'
    wrapper.vm.onDownload()
    expect(wrapper.emitted('confirm-print')[0][0]).toMatchObject({ mode: 'card', printerName: 'ZC300' })
  })
})
