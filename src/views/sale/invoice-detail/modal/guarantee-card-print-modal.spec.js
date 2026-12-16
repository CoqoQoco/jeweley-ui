import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const azureMock = vi.hoisted(() => ({ getAzureBlobAsBase64: vi.fn() }))
vi.mock('@/config/azure-storage-config.js', () => azureMock)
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

  it('ค่าเริ่มต้น = card-pdf ไม่มี printerName และไม่มีตัวเลือก A4', () => {
    const vm = mountModal().vm
    const payload = vm.buildPayload()
    expect(vm.outputOptions.map((o) => o.value)).toEqual(['card', 'card-pdf'])
    expect(payload.mode).toBe('card-pdf')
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

  it('โหมด card-pdf → emit แล้วปิด drawer', () => {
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

describe('GuaranteeCardPrintModal card-pdf + brand', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('card-pdf → ซ่อนส่วนเครื่องพิมพ์, จำโหมด, ไม่เช็กเครื่องพิมพ์, ปิด drawer', async () => {
    const wrapper = mountModal()
    wrapper.vm.outputMode = 'card'
    await wrapper.vm.$nextTick()
    wrapper.vm.outputMode = 'card-pdf'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.isCardMode).toBe(false)
    expect(wrapper.vm.isCardPdfMode).toBe(true)
    expect(localStorage.getItem('print-bridge-guarantee-output-mode')).toContain('card-pdf')
    wrapper.vm.printerName = ''
    wrapper.vm.onDownload()
    expect(wrapper.emitted('confirm-print')[0][0]).toMatchObject({ mode: 'card-pdf', printerName: '' })
    expect(wrapper.emitted('close-modal')).toBeTruthy()
  })

  it('payload มี brand (trim ชื่อ)', () => {
    const wrapper = mountModal()
    wrapper.vm.brand = { mode: 'customer', name: ' ABC ', logoDataUrl: 'data:x', logoFile: null, logoPath: null, showManufacturer: false }
    expect(wrapper.vm.buildPayload().brand).toEqual({
      mode: 'customer',
      name: 'ABC',
      logoPath: null,
      logoDataUrl: 'data:x',
      showManufacturer: false
    })
  })

  it('โหมด customer ไม่มีชื่อ → ไม่ emit', () => {
    const wrapper = mountModal()
    wrapper.vm.brand.mode = 'customer'
    wrapper.vm.brand.name = ' '
    wrapper.vm.onPreview()
    wrapper.vm.onDownload()
    expect(wrapper.emitted('preview-print')).toBeFalsy()
    expect(wrapper.emitted('confirm-print')).toBeFalsy()
  })

  it('historyModeKey ครบ 3 โหมด', () => {
    const vm = mountModal().vm
    expect(vm.historyModeKey('card-pdf')).toContain('historyModeCardPdf')
    expect(vm.historyModeKey('card')).toContain('historyModeCard')
    expect(vm.historyModeKey('a4')).toContain('historyModeA4')
  })

  it('ผู้ใช้แก้ตราสินค้าก่อนผลโหลดมา → ไม่เขียนทับ', async () => {
    const wrapper = mountModal()
    let resolve
    wrapper.vm.certificateStore = { fetchCustomerBrand: vi.fn(() => new Promise((r) => (resolve = r))) }
    await wrapper.setProps({ invoiceData: { customerCode: 'C001' }, isShowModal: true })
    wrapper.vm.brand.name = 'พิมพ์เอง'
    resolve({ brandName: 'ABC Brand', logoPath: '' })
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.brand.name).toBe('พิมพ์เอง')
    expect(wrapper.vm.brand.mode).toBe('dk')
  })

  it('ผู้ใช้อัปโหลดโลโก้ระหว่างรอ blob → ผล blob ไม่เขียนทับ', async () => {
    const wrapper = mountModal()
    let resolveBlob
    azureMock.getAzureBlobAsBase64.mockImplementation(() => new Promise((r) => (resolveBlob = r)))
    wrapper.vm.certificateStore = { fetchCustomerBrand: vi.fn().mockResolvedValue({ brandName: 'ABC', logoPath: 'brand/a.png' }) }
    await wrapper.setProps({ invoiceData: { customerCode: 'C001' }, isShowModal: true })
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.brand.logoFile = { name: 'mine.png' }
    wrapper.vm.brand.logoPath = null
    wrapper.vm.brand.logoDataUrl = 'data:mine'
    resolveBlob('data:from-blob')
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.brand.logoDataUrl).toBe('data:mine')
  })

  it('fetch ล้มเหลว → ไม่ throw และคง dk', async () => {
    const wrapper = mountModal()
    wrapper.vm.certificateStore = { fetchCustomerBrand: vi.fn().mockRejectedValue(new Error('500')) }
    await wrapper.setProps({ invoiceData: { customerCode: 'C001' }, isShowModal: true })
    await expect(wrapper.vm.loadBrandDefaults(wrapper.vm.mastersRequestId)).resolves.toBeUndefined()
    expect(wrapper.vm.brand.mode).toBe('dk')
  })

  it('WALKIN ไม่เรียก fetchCustomerBrand, ลูกค้าปกติเรียกและตั้ง customer', async () => {
    const wrapper = mountModal()
    const fetchCustomerBrand = vi.fn().mockResolvedValue({ brandName: 'ABC Brand', logoPath: '' })
    wrapper.vm.certificateStore = { fetchCustomerBrand }
    await wrapper.setProps({ invoiceData: { customerCode: 'WALKIN' } })
    await wrapper.vm.loadBrandDefaults(wrapper.vm.mastersRequestId)
    expect(fetchCustomerBrand).not.toHaveBeenCalled()

    await wrapper.setProps({ invoiceData: { customerCode: 'C001' }, isShowModal: true })
    await new Promise((r) => setTimeout(r, 0))
    expect(fetchCustomerBrand).toHaveBeenCalledWith({ customerCode: 'C001' }, { skipError: true, skipLoading: true })
    expect(wrapper.vm.brand.mode).toBe('customer')
    expect(wrapper.vm.brand.name).toBe('ABC Brand')
    expect(wrapper.vm.brandAutoFilled).toBe(true)
    wrapper.vm.onBrandNameInput('แก้เอง')
    expect(wrapper.vm.brandAutoFilled).toBe(false)
  })

  it('ป้ายระบบเติม หายเมื่อเปลี่ยนโหมด/ลบโลโก้', () => {
    const wrapper = mountModal()
    wrapper.vm.brandAutoFilled = true
    wrapper.vm.onBrandModeChange('dk')
    expect(wrapper.vm.brandAutoFilled).toBe(false)
    wrapper.vm.brandAutoFilled = true
    wrapper.vm.onBrandLogoClear()
    expect(wrapper.vm.brandAutoFilled).toBe(false)
  })

  it('ชื่อว่างในโหมด customer → ตั้ง brandNameError แล้วล้างเมื่อพิมพ์', () => {
    const wrapper = mountModal()
    wrapper.vm.onBrandModeChange('customer')
    expect(wrapper.vm.validateBrand()).toBe(false)
    expect(wrapper.vm.brandNameError).toBe('view.sale.guaranteeCard.brand.validation.nameRequired')
    wrapper.vm.onBrandNameInput('ABC')
    expect(wrapper.vm.brandNameError).toBe('')
    expect(wrapper.vm.validateBrand()).toBe(true)
  })

  it('ชื่อยาวเกิน → brandNameTruncated เป็น true', () => {
    const wrapper = mountModal()
    wrapper.vm.onBrandModeChange('customer')
    wrapper.vm.onBrandNameInput('ABC')
    expect(wrapper.vm.brandNameTruncated).toBe(false)
    wrapper.vm.onBrandNameInput('X'.repeat(80))
    expect(wrapper.vm.brandNameTruncated).toBe(true)
  })
})

describe('GuaranteeCardPrintModal brand report', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('มีตัวเลือก report ใน brandModeOptions', () => {
    const wrapper = mountModal()
    expect(wrapper.vm.brandModeOptions.map((o) => o.value)).toEqual(['dk', 'customer', 'report'])
    expect(wrapper.vm.brandModeOptions[2].label).toContain('modeReport')
  })

  it('auto-fill แบรนด์ลูกค้า แล้วสลับเป็น report → payload ไม่หลุดชื่อ/โลโก้ และ validate ผ่าน', () => {
    const wrapper = mountModal()
    const vm = wrapper.vm.$.proxy
    vm.brand = { mode: 'customer', name: 'ABC Brand', logoPath: 'brand/a.png', logoFile: null, logoDataUrl: 'data:logo', showManufacturer: true }
    vm.onBrandModeChange('report')
    expect(vm.brand.name).toBe('ABC Brand')
    expect(vm.buildPayload().brand).toEqual({ mode: 'report', name: '', logoPath: null, logoDataUrl: null, showManufacturer: false })
    vm.onPreview()
    expect(wrapper.emitted('preview-print')[0][0].brand).toMatchObject({ mode: 'report', name: '', logoDataUrl: null })
    vm.onBrandModeChange('customer')
    expect(vm.buildPayload().brand).toMatchObject({ mode: 'customer', name: 'ABC Brand', logoDataUrl: 'data:logo' })
  })
})
