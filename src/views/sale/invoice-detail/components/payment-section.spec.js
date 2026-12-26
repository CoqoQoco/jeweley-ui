import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import PaymentSection from './payment-section.vue'
import PreviewImage from '@/components/image/PreviewImage.vue'

const create = (invoiceData) =>
  shallowMount(PaymentSection, {
    props: { invoiceData, grandTotalRounded: 1000 },
    global: {
      mocks: { $t: (key, params) => (params ? `${key}:${JSON.stringify(params)}` : key) },
      stubs: { SectionCardGeneric: { template: '<div><slot /></div>' } }
    }
  })

describe('PaymentSection', () => {
  it('สลิปส่ง path จาก DB ตรง ๆ ให้ PreviewImage', () => {
    const wrapper = create({ payments: [{ payment: 1, amount: 1, imagePath: 'Payment/a.jpg' }] })

    expect(wrapper.findComponent(PreviewImage).props()).toMatchObject({
      imageName: 'Payment/a.jpg',
      type: '',
      width: 40,
      height: 40
    })
  })

  it('มีรายการรับเงิน = แสดงวิธีที่รับจริง + จำนวนวันเครดิต · ไม่มี = วิธีตอนออกบิล', () => {
    const received = create({ payment: 5, paymentDay: 30, payments: [{ payment: 6, amount: 1 }] })
    const line = received.find('.payment-method-line').text()
    expect(line).toContain('receivedWith')
    expect(line).toContain('paymentMethods.alipay')
    expect(line).toContain('30')

    const none = create({ payment: 5, payments: [] })
    const noneLine = none.find('.payment-method-line').text()
    expect(noneLine).toContain('invoiceDetail.invoiceMethod')
    expect(noneLine).toContain('paymentMethod.creditTerm')
  })

  it('ไม่มีวิธี = ซ่อนทั้งบรรทัด แต่คงจำนวนวันเครดิตถ้ามี', () => {
    expect(create({ payments: [] }).find('.payment-method-line').exists()).toBe(false)

    const line = create({ payments: [], paymentDay: 45 }).find('.payment-method-line').text()
    expect(line).toBe('45 view.sale.invoiceDetail.dayUnit')
  })
})
