import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import usePaymentSubmit from './usePaymentSubmit.js'

vi.mock('@/services/alert/sweetAlerts.js', () => ({ success: vi.fn(), warning: vi.fn() }))

import { success, warning } from '@/services/alert/sweetAlerts.js'

const payload = (extra) => ({
  invoiceNumber: 'INV-1',
  paymentDate: new Date(2026, 0, 1),
  amount: 400,
  payment: 1,
  paymentName: 'x',
  addAnother: true,
  ...extra
})

function setup({ create, reload, visible = true, hasNext = true } = {}) {
  const startNextPayment = vi.fn(() => hasNext)
  const vm = mount({
    mixins: [usePaymentSubmit],
    components: {
      PaymentForm: { template: '<i />', methods: { startNextPayment: (recorded) => startNextPayment(recorded) } }
    },
    template: '<div><PaymentForm ref="paymentForm" /></div>',
    data: () => ({ invoiceData: { invoiceNumber: 'INV-1', payments: [] }, formVisible: visible }),
    methods: {
      async reloadPaymentInvoice() {
        return reload ? reload(this) : true
      },
      setPaymentFormVisible(value) {
        this.formVisible = value
      },
      isPaymentFormVisible() {
        return this.formVisible
      },
      paymentMessages: () => ({ recorded: 'recorded', previousRecorded: 'previous', outcomeUnknown: 'unknown' })
    }
  }).vm
  const keys = []
  vm.invoiceStore = {
    createPayment: vi.fn(async (formData) => {
      keys.push(formData.get('IdempotencyKey'))
      return create ? create(vm, formData) : { ok: true }
    })
  }
  return { vm, keys, startNextPayment }
}

// server บันทึกแล้ว (มีรายการพร้อม key) แต่ response หาย
const lost = (vm, formData) => {
  vm.invoiceData.payments.push({ payment: 2, amount: 400, idempotencyKey: formData.get('IdempotencyKey') })
  throw new Error('network')
}

describe('usePaymentSubmit — บันทึกและเพิ่มอีกประเภท', () => {
  beforeEach(() => vi.clearAllMocks())

  it('สำเร็จ: ฟอร์มเปิดค้าง เริ่มรายการถัดไป และใช้ key ใหม่', async () => {
    const t = setup()
    await t.vm.handleSavePayment(payload())
    await t.vm.handleSavePayment(payload({ payment: 6 }))

    expect(t.vm.formVisible).toBe(true)
    expect(t.startNextPayment).toHaveBeenNthCalledWith(1, { payment: 1, amount: 400 })
    expect(t.keys[0]).not.toBe(t.keys[1])
    expect(success).not.toHaveBeenCalled()
  })

  it('ล็อกการบันทึกจนโหลดใบใหม่เสร็จ แล้วจึงเริ่มรายการถัดไป', async () => {
    let release
    const t = setup({ reload: () => new Promise((resolve) => (release = resolve)) })
    const running = t.vm.handleSavePayment(payload())
    await new Promise((resolve) => setTimeout(resolve))

    expect(t.vm.savingPayment).toBe(true)
    expect(t.startNextPayment).not.toHaveBeenCalled()

    release(true)
    await running
    expect(t.startNextPayment).toHaveBeenCalledTimes(1)
    expect(t.vm.savingPayment).toBe(false)
  })

  it.each([
    ['ครบยอดแล้ว', { hasNext: false }],
    ['โหลดใบใหม่ไม่สำเร็จ', { reload: () => false }]
  ])('%s: ปิดฟอร์มและแจ้งสำเร็จ', async (_, options) => {
    const t = setup(options)
    await t.vm.handleSavePayment(payload())

    expect(t.vm.formVisible).toBe(false)
    expect(success).toHaveBeenCalledWith('recorded')
  })

  it('ผู้ใช้ปิดฟอร์มระหว่างรอ: ไม่เปิดกลับ ไม่ล้างฟอร์ม', async () => {
    const t = setup({
      create: (vm) => {
        vm.formVisible = false
        return { ok: true }
      }
    })
    await t.vm.handleSavePayment(payload())

    expect(t.vm.formVisible).toBe(false)
    expect(t.startNextPayment).not.toHaveBeenCalled()
    expect(success).toHaveBeenCalledWith('recorded')
  })

  it('response หายแต่บันทึกแล้ว: เดินลำดับเดียวกัน ใช้ข้อมูลจากรายการที่เข้าระบบ', async () => {
    const t = setup({ create: lost })
    await t.vm.handleSavePayment(payload())

    expect(t.vm.formVisible).toBe(true)
    expect(t.vm.paymentKey).toBe(null)
    expect(t.startNextPayment).toHaveBeenCalledWith({ payment: 2, amount: 400 })
    // แทน popup error ของ axios-helper
    expect(success).toHaveBeenCalledWith('recorded')
  })

  it('ตรวจพบตอนกดซ้ำว่ารายการก่อนเข้าระบบแล้ว: ไม่ยิงซ้ำ เตือน และล้างฟอร์ม', async () => {
    let firstKey
    const t = setup({
      create: (_, formData) => {
        firstKey = formData.get('IdempotencyKey')
        throw new Error('network')
      }
    })
    await t.vm.handleSavePayment(payload())
    expect(t.vm.paymentOutcomeUnknown).toBe(true)
    expect(t.startNextPayment).not.toHaveBeenCalled()

    t.vm.invoiceData.payments.push({ payment: 1, amount: 400, idempotencyKey: firstKey })
    await t.vm.handleSavePayment(payload({ payment: 6 }))

    expect(t.keys).toHaveLength(1)
    expect(t.startNextPayment).toHaveBeenCalledWith({ payment: 1, amount: 400 })
    expect(warning).toHaveBeenLastCalledWith('previous')
  })

  it('ปุ่มบันทึกปกติ: ปิดฟอร์มเหมือนเดิม', async () => {
    const t = setup()
    await t.vm.handleSavePayment(payload({ addAnother: false }))

    expect(t.vm.formVisible).toBe(false)
    expect(t.startNextPayment).not.toHaveBeenCalled()
    expect(success).toHaveBeenCalledWith('recorded')
  })

  it('ระหว่างบันทึกเปิดฟอร์มไม่ได้ · จบรอบแล้วเปิดได้', async () => {
    let release
    const t = setup({ reload: () => new Promise((resolve) => (release = resolve)) })
    const running = t.vm.handleSavePayment(payload({ addAnother: false }))
    await new Promise((resolve) => setTimeout(resolve))

    await t.vm.openPaymentForm()
    expect(t.vm.formVisible).toBe(false)

    release(true)
    await running
    await t.vm.openPaymentForm()
    expect(t.vm.formVisible).toBe(true)
    expect(t.vm.paymentKey).toBe(null)
    expect(t.vm.paymentOutcomeUnknown).toBe(false)
  })

  it('ไม่รู้ผล: เปิดฟอร์มได้และคง key เดิม', async () => {
    const t = setup({
      create: () => {
        throw new Error('network')
      }
    })
    await t.vm.handleSavePayment(payload({ addAnother: false }))
    t.vm.formVisible = false

    await t.vm.openPaymentForm()

    expect(t.vm.formVisible).toBe(true)
    expect(t.vm.paymentKey).toBe(t.keys[0])
  })
})
