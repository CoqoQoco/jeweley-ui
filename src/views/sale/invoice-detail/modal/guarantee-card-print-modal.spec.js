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

describe('GuaranteeCardPrintModal goods specify style', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('เปลี่ยน style → คำนวณใหม่เฉพาะการ์ดที่ไม่ได้แก้เอง + จำค่าไว้', async () => {
    const wrapper = mountModal()
    wrapper.vm.cards = [
      { selected: true, goodsSpecifyRaw: '9K RING YG DI', goodsSpecify: '9K Yellow Gold Ring', goodsSpecifyDirty: false, gemRows: [] },
      { selected: true, goodsSpecifyRaw: '9K RING YG DI', goodsSpecify: 'แก้เอง', goodsSpecifyDirty: false, gemRows: [] }
    ]
    wrapper.vm.onGoodsSpecifyInput(wrapper.vm.cards[1], 'แก้เอง')
    wrapper.vm.goodsSpecifyStyle = 'withGems'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.cards[0].goodsSpecify).toBe('9K Yellow Gold Ring with Diamond')
    expect(wrapper.vm.cards[1].goodsSpecify).toBe('แก้เอง')
    expect(localStorage.getItem('guarantee-goods-specify-style')).toContain('withGems')
  })
})

describe('GuaranteeCardPrintModal masters async', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  const items = [{ productNameEn: '18K PENDANT WG D/R(SO)', qty: 1, materials: [] }]
  const masters = {
    gems: [{ code: 'RU(SO)', nameEn: 'Songea Ruby' }, { code: 'DI', nameEn: 'Diamond' }],
    golds: []
  }

  function mountOpen() {
    setActivePinia(createPinia())
    const wrapper = shallowMount(GuaranteeCardPrintModal, {
      global: { mocks: { $t: (key) => key } },
      props: { isShowModal: false, invoiceData: {}, invoiceItems: items }
    })
    localStorage.setItem('guarantee-goods-specify-style', 'withGems')
    return wrapper
  }

  it('สร้างการ์ดทันทีด้วย fallback แล้ว re-expand เมื่อ master มา (ข้ามใบที่แก้เอง)', async () => {
    const wrapper = mountOpen()
    let resolve
    wrapper.vm.loadMasters = () => new Promise((r) => (resolve = r))
    await wrapper.setProps({ isShowModal: true })
    expect(wrapper.vm.cards[0].goodsSpecify).toBe('18K White Gold Pendant with Diamond & Ruby')
    resolve(masters)
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.cards[0].goodsSpecify).toBe('18K White Gold Pendant with Diamond & Songea Ruby')
  })

  it('ปิดแล้วเปิดใหม่ → ผลเก่าที่มาช้าไม่ถูกใช้', async () => {
    const wrapper = mountOpen()
    const resolvers = []
    wrapper.vm.loadMasters = () => new Promise((r) => resolvers.push(r))
    await wrapper.setProps({ isShowModal: true })
    await wrapper.setProps({ isShowModal: false })
    resolvers[0](masters)
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.gemMaster).toEqual([])
  })
})

describe('GuaranteeCardPrintModal reset edited goods specify', () => {
  it('คืนค่าตามรูปแบบ → คำนวณจาก raw ตาม style ปัจจุบัน และล้าง dirty', () => {
    const wrapper = mountModal()
    wrapper.vm.goodsSpecifyStyle = 'short'
    const card = { selected: true, goodsSpecifyRaw: '9K RING YG DI', goodsSpecify: 'x', goodsSpecifyDirty: true, gemRows: [] }
    wrapper.vm.cards = [card]
    wrapper.vm.resetGoodsSpecify(wrapper.vm.cards[0])
    expect(wrapper.vm.cards[0].goodsSpecify).toBe('9K Yellow Gold Ring')
    expect(wrapper.vm.cards[0].goodsSpecifyDirty).toBe(false)
  })
})
