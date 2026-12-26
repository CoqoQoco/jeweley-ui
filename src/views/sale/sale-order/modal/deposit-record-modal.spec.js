import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import DepositRecordModal from './deposit-record-modal.vue'

vi.mock('@/services/alert/sweetAlerts.js', () => ({
  warning: vi.fn(),
  confirmSubmit: vi.fn((msg, title, callback) => callback({ isConfirmed: true }))
}))

import { confirmSubmit, warning } from '@/services/alert/sweetAlerts.js'

vi.mock('@/stores/modules/api/master/master-bank-store.js', () => ({
  useMasterBankStore: () => ({ fetchBankList: vi.fn().mockResolvedValue([]) })
}))

async function filled(amount = 500) {
  const wrapper = shallowMount(DepositRecordModal, {
    props: { isShowModal: true, soNumber: 'SO-1', grandTotalRounded: 1000 },
    global: { mocks: { $t: (key) => key } }
  })
  await flushPromises()
  wrapper.vm.depositData.paymentMethod = 'alipay'
  await wrapper.vm.$nextTick()
  wrapper.vm.depositData.amount = amount
  return wrapper
}

describe('DepositRecordModal — สลิป', () => {
  beforeEach(() => vi.clearAllMocks())

  it('กำลังบีบรูป → ไม่ emit', async () => {
    const wrapper = await filled()
    wrapper.vm.compressingSlip = true

    wrapper.vm.onSubmit()

    expect(wrapper.emitted('save-deposit')).toBeFalsy()
  })

  it('รูปใช้ไม่ได้ + ยกเลิก → ไม่ emit · ยืนยัน → emit โดยไม่มีสลิป', async () => {
    confirmSubmit.mockImplementationOnce(() => {})
    const wrapper = await filled()
    wrapper.vm.slipFailed = true

    wrapper.vm.onSubmit()
    expect(wrapper.emitted('save-deposit')).toBeFalsy()
    expect(wrapper.vm.slipFailed).toBe(true)

    wrapper.vm.onSubmit()
    const [[formData]] = wrapper.emitted('save-deposit')
    expect(formData.get('Payment')).toBe('6')
    expect(formData.has('ReceiptImage')).toBe(false)
  })

  it('ยืนยันไม่แนบสลิปแล้ว validation ปกติยังทำงาน', async () => {
    const wrapper = await filled(0)
    wrapper.vm.slipFailed = true

    wrapper.vm.onSubmit()

    expect(warning).toHaveBeenCalledWith('view.sale.soDeposit.validation.amountRequired')
    expect(wrapper.emitted('save-deposit')).toBeFalsy()
  })
})
