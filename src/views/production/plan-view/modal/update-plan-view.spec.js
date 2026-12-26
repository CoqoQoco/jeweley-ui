import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const post = vi.fn()
const success = vi.fn()
const warning = vi.fn()
const confirmSubmit = vi.fn()

vi.mock('@/axios/axios-helper.js', () => ({
  default: { jewelry: { post: (...args) => post(...args) } }
}))
vi.mock('@/services/alert/sweetAlerts.js', () => ({
  success: (...args) => success(...args),
  warning: (...args) => warning(...args),
  confirmSubmit: (...args) => confirmSubmit(...args)
}))

import UpdatePlanView from './update-plan-view.vue'

const SAVE = 'ProductionPlan/ProductionPlanUpdateHeader'
const PREVIEW = 'ProductionPlan/ProductionPlanUpdateHeaderPreview'

const plan = (over = {}) => ({
  id: 1,
  wo: 'WO1',
  woNumber: 2,
  status: 50,
  mold: 'M-1',
  requestDate: '2026-09-30T00:00:00Z',
  customerNumber: 'C-1',
  customerType: 'L',
  productName: 'Ring',
  productNumber: 'P-1',
  productType: 'R',
  productQty: 4,
  productQtyUnit: 'PC',
  productDetail: 'detail',
  remark: null,
  gold: 'YG',
  goldSize: '9K',
  ...over
})

const MASTERS = {
  masterCustomerType: [{ code: 'L', description: 'L: local' }],
  masterProductType: [{ code: 'R', description: 'R: ring' }],
  masterGold: [{ nameEn: 'YG', description: 'YG: yellow' }],
  masterGoldSize: [
    { nameEn: '9K', description: '9K' },
    { nameEn: '18K', description: '18K' }
  ]
}
const NO_MASTERS = {
  masterCustomerType: [],
  masterProductType: [],
  masterGold: [],
  masterGoldSize: []
}

const calls = (url) => post.mock.calls.filter((c) => c[0] === url)

const stubs = {
  modal: { template: '<div><slot name="title" /><slot name="content" /><slot name="action" /></div>' },
  AutoCompleteGeneric: { props: ['modelValue'], template: '<i />' },
  CalendarGeneric: { props: ['modelValue'], template: '<i />' },
  DropdownGeneric: { name: 'DropdownGeneric', props: ['modelValue', 'options', 'inputId'], template: '<i />' },
  UpdatePlanConfirm: {
    name: 'UpdatePlanConfirm',
    props: ['preview', 'masters', 'reason', 'reasonError'],
    emits: ['update:reason'],
    template: '<div class="confirm">{{ reasonError }}</div>'
  }
}

const mountModal = async (props = {}) => {
  const wrapper = mount(UpdatePlanView, {
    props: { isShow: false, modelValue: plan(), ...MASTERS, ...props },
    global: { mocks: { $t: (key) => key }, stubs }
  })
  await wrapper.setProps({ isShow: true })
  await flushPromises()
  return wrapper
}

const dropdown = (wrapper, inputId) =>
  wrapper.findAllComponents({ name: 'DropdownGeneric' }).find((x) => x.props('inputId') === inputId)

const click = async (wrapper, testid) => {
  await wrapper.find(`[data-testid="${testid}"]`).trigger('click')
  await flushPromises()
}
const submitForm = async (wrapper) => {
  await wrapper.find('form').trigger('submit')
  await flushPromises()
}

describe('update-plan-view', () => {
  beforeEach(() => {
    post.mockReset()
    success.mockReset()
    warning.mockReset()
    confirmSubmit.mockReset()
    post.mockResolvedValue({})
  })

  it('master มาหลัง plan: ค่าเดิมค้างอยู่ตั้งแต่เปิด และได้ตัวเลือกจริงเมื่อ master มา', async () => {
    const wrapper = await mountModal(NO_MASTERS)
    expect(dropdown(wrapper, 'plan-edit-gold-size').props('modelValue')).toBe('9K')
    expect(dropdown(wrapper, 'plan-edit-gold-size').props('options')).toEqual([
      { nameEn: '9K', description: '9K' }
    ])

    await wrapper.setProps(MASTERS)
    expect(dropdown(wrapper, 'plan-edit-product-type').props('modelValue')).toBe('R')
    expect(dropdown(wrapper, 'plan-edit-product-type').props('options')).toEqual(
      MASTERS.masterProductType
    )
  })

  it('plan มาหลังเปิด: เติมเฉพาะช่องที่ผู้ใช้ยังไม่แตะ', async () => {
    const wrapper = await mountModal({ modelValue: {} })
    await wrapper.find('#plan-edit-product-name').setValue('typed')
    await wrapper.setProps({ modelValue: plan() })

    expect(wrapper.find('#plan-edit-product-name').element.value).toBe('typed')
    expect(wrapper.find('#plan-edit-product-number').element.value).toBe('P-1')
    expect(dropdown(wrapper, 'plan-edit-gold').props('modelValue')).toBe('YG')
  })

  it('ปิดแล้วเปิดใหม่ได้ค่าจริงของใบ', async () => {
    const wrapper = await mountModal()
    await wrapper.find('#plan-edit-product-name').setValue('changed')
    dropdown(wrapper, 'plan-edit-gold-size').vm.$emit('update:modelValue', '18K')

    await wrapper.setProps({ isShow: false })
    await wrapper.setProps({ isShow: true })

    expect(wrapper.find('#plan-edit-product-name').element.value).toBe('Ring')
    expect(dropdown(wrapper, 'plan-edit-gold-size').props('modelValue')).toBe('9K')
  })

  it('ใบยังไม่สำเร็จ: ยืนยันแบบเดิม ไม่ยิง preview และส่งค่าที่ไม่อยู่ใน master กลับตามเดิม', async () => {
    const wrapper = await mountModal({
      modelValue: plan({ gold: 'OLD', goldSize: '96.5', productType: 'ZZ', customerType: 'Q' })
    })
    await submitForm(wrapper)

    expect(calls(PREVIEW)).toHaveLength(0)
    expect(confirmSubmit).toHaveBeenCalledTimes(1)

    await confirmSubmit.mock.calls[0][2]()
    expect(calls(SAVE)[0][1]).toMatchObject({
      gold: 'OLD',
      goldSize: '96.5',
      productType: 'ZZ',
      customerType: 'Q',
      productQty: 4
    })
    expect(calls(SAVE)[0][1]).not.toHaveProperty('reason')
  })

  describe('ใบสำเร็จ', () => {
    const completed = () => plan({ status: 100 })
    const openState = { isQtyLocked: false, receivedQty: 4, receiptQty: 4, changes: [] }
    const changed = {
      ...openState,
      changes: [{ field: 'goldSize', oldValue: '9K', newValue: '18K' }],
      stocks: []
    }

    const openWithChange = async (saveResult = {}) => {
      post.mockImplementation((url) => {
        if (url === SAVE) return Promise.resolve(saveResult)
        return Promise.resolve(calls(PREVIEW).length > 1 ? changed : openState)
      })
      const wrapper = await mountModal({ modelValue: completed() })
      dropdown(wrapper, 'plan-edit-gold-size').vm.$emit('update:modelValue', '18K')
      await submitForm(wrapper)
      return wrapper
    }

    it('เรียก preview ตอนเปิดด้วยค่าเดิม และล็อกจำนวนเมื่อยังรับไม่ครบ', async () => {
      post.mockResolvedValue({ ...openState, isQtyLocked: true, receivedQty: 2 })
      const wrapper = await mountModal({ modelValue: completed() })

      expect(calls(PREVIEW)[0][1]).toMatchObject({ productQty: 4, goldSize: '9K' })
      expect(wrapper.find('#plan-edit-qty').element.disabled).toBe(true)
      expect(wrapper.find('[data-testid="qty-locked"]').text()).toContain('qtyLocked')
    })

    it.each([
      [4, 'completedReceivedNotice'],
      [0, 'completedNotice']
    ])('รับแล้ว %i ชิ้น ใช้ข้อความ %s', async (receivedQty, key) => {
      post.mockResolvedValue({ ...openState, receivedQty })
      const wrapper = await mountModal({ modelValue: completed() })

      expect(wrapper.find('[data-testid="completed-notice"]').text()).toBe(
        `view.production.planView.editHeader.${key}`
      )
    })

    it('preview ตอนเปิดล้ม ฟอร์มยังใช้ได้', async () => {
      post.mockRejectedValue(new Error('x'))
      const wrapper = await mountModal({ modelValue: completed() })

      expect(wrapper.find('#plan-edit-product-name').element.value).toBe('Ring')
      expect(wrapper.find('#plan-edit-qty').element.disabled).toBe(false)
    })

    it('ไม่มีอะไรเปลี่ยน: แจ้งเตือน ไม่เข้าหน้ายืนยัน ไม่บันทึก', async () => {
      post.mockResolvedValue(openState)
      const wrapper = await mountModal({ modelValue: completed() })
      await submitForm(wrapper)

      expect(warning).toHaveBeenCalledTimes(1)
      expect(wrapper.find('.confirm').exists()).toBe(false)
      expect(calls(SAVE)).toHaveLength(0)
    })

    it('เหตุผลบังคับ แล้วบันทึกได้ครั้งเดียวพร้อม reason', async () => {
      const wrapper = await openWithChange({
        printLabelStockNumbers: ['DK1'],
        checkPriceStockNumbers: ['DK1'],
        isQtyLocked: true
      })
      expect(wrapper.find('.confirm').exists()).toBe(true)

      await click(wrapper, 'confirm-save')
      expect(wrapper.find('.confirm').text()).toBe('view.production.planView.editHeader.reasonRequired')
      expect(calls(SAVE)).toHaveLength(0)

      wrapper.findComponent({ name: 'UpdatePlanConfirm' }).vm.$emit('update:reason', ' ผิด ')
      await flushPromises()
      const button = wrapper.find('[data-testid="confirm-save"]')
      button.trigger('click')
      button.trigger('click')
      await flushPromises()

      expect(calls(SAVE)).toHaveLength(1)
      expect(calls(SAVE)[0][1]).toMatchObject({ goldSize: '18K', reason: 'ผิด' })
      const html = success.mock.calls[0][0]
      for (const expected of ['savedNote', 'printLabel', 'checkPrice', 'DK1', 'reloadReceipt'])
        expect(html).toContain(expected)
      success.mock.calls[0][2]()
      expect(wrapper.emitted('fetch')).toHaveLength(1)
    })

    it('ผลบันทึกแสดงสีวัตถุดิบเดิม รูปตามแม่พิมพ์ และ warnings', async () => {
      const wrapper = await openWithChange({
        changes: [{ field: 'mold' }],
        stocks: [{ isChanged: true }],
        materialColorMismatchStockNumbers: ['DK2'],
        warnings: ['<b>เตือน</b>']
      })
      wrapper.findComponent({ name: 'UpdatePlanConfirm' }).vm.$emit('update:reason', 'x')
      await click(wrapper, 'confirm-save')

      const html = success.mock.calls[0][0]
      for (const expected of ['materialColorNote', 'DK2', 'moldImageNote', '&lt;b&gt;เตือน'])
        expect(html).toContain(expected)
      expect(html).toContain('text-align: left')
      expect(html).not.toContain('<b>')
    })

    const typeReason = async (wrapper, text) => {
      wrapper.findComponent({ name: 'UpdatePlanConfirm' }).vm.$emit('update:reason', text)
      await flushPromises()
    }
    const confirmView = (wrapper) => wrapper.findComponent({ name: 'UpdatePlanConfirm' })

    it('กลับไปแก้: ไม่บันทึก ค่าที่แก้และเหตุผลยังอยู่ ล้างเมื่อเปิดใหม่', async () => {
      const wrapper = await openWithChange()
      await typeReason(wrapper, 'เหตุผล')
      await click(wrapper, 'back-to-edit')

      expect(wrapper.find('.confirm').exists()).toBe(false)
      expect(dropdown(wrapper, 'plan-edit-gold-size').props('modelValue')).toBe('18K')
      expect(calls(SAVE)).toHaveLength(0)

      await submitForm(wrapper)
      expect(confirmView(wrapper).props('reason')).toBe('เหตุผล')

      await wrapper.setProps({ isShow: false })
      await wrapper.setProps({ isShow: true })
      await flushPromises()
      dropdown(wrapper, 'plan-edit-gold-size').vm.$emit('update:modelValue', '18K')
      await submitForm(wrapper)
      expect(confirmView(wrapper).props('reason')).toBe('')
    })

    const rejectSave = async (rePreview) => {
      const wrapper = await openWithChange()
      post.mockImplementation((url) =>
        url === SAVE ? Promise.reject(new Error('400')) : rePreview()
      )
      await typeReason(wrapper, 'เหตุผล')
      await click(wrapper, 'confirm-save')
      return wrapper
    }

    it('บันทึกไม่ผ่าน: ขอ preview ใหม่ ปุ่มกดไม่ได้ระหว่างรอ เหตุผลยังอยู่ ไม่บันทึกซ้ำเอง', async () => {
      let release
      const wrapper = await rejectSave(() => new Promise((resolve) => (release = resolve)))
      const button = () => wrapper.find('[data-testid="confirm-save"]').element

      expect(button().disabled).toBe(true)
      const fresh = { ...changed, changes: [{ field: 'goldSize', oldValue: '14K', newValue: '18K' }] }
      release(fresh)
      await flushPromises()

      expect(button().disabled).toBe(false)
      expect(confirmView(wrapper).props('preview')).toEqual(fresh)
      expect(confirmView(wrapper).props('reason')).toBe('เหตุผล')
      expect(calls(SAVE)).toHaveLength(1)
    })

    it('บันทึกไม่ผ่านและ preview ใหม่ก็ล้ม: กลับหน้าฟอร์ม ค่าที่แก้ยังอยู่', async () => {
      const wrapper = await rejectSave(() => Promise.reject(new Error('400')))

      expect(wrapper.find('.confirm').exists()).toBe(false)
      expect(dropdown(wrapper, 'plan-edit-gold-size').props('modelValue')).toBe('18K')
      expect(wrapper.find('[data-testid="save-plan-header"]').element.disabled).toBe(false)
      expect(calls(SAVE)).toHaveLength(1)
    })

    it('ปิดแล้วเปิดใหม่ระหว่างรอ preview ใหม่: response เก่าไม่เปิดหน้ายืนยัน', async () => {
      let release
      const wrapper = await rejectSave(() => new Promise((resolve) => (release = resolve)))
      await wrapper.setProps({ isShow: false })
      post.mockResolvedValue(openState)
      await wrapper.setProps({ isShow: true })
      await flushPromises()
      release(changed)
      await flushPromises()

      expect(wrapper.find('.confirm').exists()).toBe(false)
      expect(wrapper.find('[data-testid="save-plan-header"]').element.disabled).toBe(false)
    })

    it.each([
      ['สำเร็จ', (done) => done.resolve(openState)],
      ['ล้ม', (done) => done.reject(new Error('x'))]
    ])('ช่องจำนวนปิดจนรู้สถานะรับสินค้า แล้วเปิดเมื่อเรียก%s', async (name, finish) => {
      let done
      post.mockImplementation(
        () => new Promise((resolve, reject) => (done = { resolve, reject }))
      )
      const wrapper = await mountModal({ modelValue: completed() })
      expect(wrapper.find('#plan-edit-qty').element.disabled).toBe(true)

      finish(done)
      await flushPromises()
      expect(wrapper.find('#plan-edit-qty').element.disabled).toBe(false)
    })
  })
})
