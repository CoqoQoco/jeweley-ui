/**
 * usePaymentSubmit — mixin บันทึกรับชำระใบแจ้งหนี้ (เว็บ + มือถือ) พร้อมวงจร IdempotencyKey
 *
 * หน้าที่ใช้ต้องมี data `invoiceData`, `invoiceStore` และ method
 *   reloadPaymentInvoice(invoiceNumber) → true เมื่อโหลดใบใหม่สำเร็จ
 *   setPaymentFormVisible(visible)
 *   isPaymentFormVisible()
 *   paymentMessages() → { recorded, previousRecorded, outcomeUnknown }
 * และฟอร์มรับชำระต้องผูก ref="paymentForm" พร้อม method startNextPayment(recorded) → false เมื่อครบยอดแล้ว
 *
 * กติกา: key ถูกใช้ซ้ำจนกว่าจะรู้ผล และ "รู้ผลว่าบันทึกแล้ว" ดูจาก invoiceData.payments[].idempotencyKey
 */
import { success, warning } from '@/services/alert/sweetAlerts.js'
import { generateId } from '@/services/utils/generate-id.js'
import { isPaymentOutcomeUnknown } from '@/services/utils/payment-outcome.js'

const OPTIONAL_FIELDS = {
  BankCode: 'bankCode',
  BankBranch: 'bankBranch',
  ReferenceNumber: 'referenceNumber',
  Remark: 'remark',
  ReceiptImage: 'receiptImage'
}

function buildPaymentFormData(paymentData, key) {
  const formData = new FormData()
  formData.append('IdempotencyKey', key)
  formData.append('AllowOverpay', !!paymentData.allowOverpay)
  formData.append('InvoiceNumber', paymentData.invoiceNumber)
  formData.append('PaymentDate', paymentData.paymentDate.toISOString())
  formData.append('Amount', paymentData.amount)
  formData.append('Payment', paymentData.payment)
  formData.append('PaymentName', paymentData.paymentName)

  Object.entries(OPTIONAL_FIELDS).forEach(([name, prop]) => {
    if (paymentData[prop]) formData.append(name, paymentData[prop])
  })

  return formData
}

export default {
  data() {
    return {
      savingPayment: false,
      paymentKey: null,
      paymentOutcomeUnknown: false
    }
  },

  methods: {
    async openPaymentForm() {
      // ระหว่างบันทึก ฟอร์มยังถือค่าที่ส่งไปแล้ว เปิดกลับมาอาจรับเงินซ้ำด้วย key ใหม่
      if (this.savingPayment) return

      if (this.paymentOutcomeUnknown) {
        this.savingPayment = true
        try {
          // server อาจบันทึกเสร็จหลังการโหลดครั้งก่อน
          await this.reloadForPayment(this.invoiceData.invoiceNumber)
          if (await this.finishIfRecorded({ previous: true })) return
          this.warnOutcomeUnknown()
        } finally {
          this.savingPayment = false
        }
      }
      this.setPaymentFormVisible(true)
    },

    async handleSavePayment(paymentData) {
      if (this.savingPayment) return
      this.savingPayment = true

      try {
        const { invoiceNumber, addAnother } = paymentData
        const wasUnknown = this.paymentOutcomeUnknown

        if (wasUnknown) {
          await this.reloadForPayment(invoiceNumber)
          // ข้อมูลที่เพิ่งกรอกไม่ได้ถูกส่ง ห้ามขึ้นข้อความสำเร็จเหมือนบันทึกรายการนี้
          if (await this.finishIfRecorded({ previous: true, addAnother })) return
        }

        this.paymentKey = this.paymentKey || generateId()

        // ต้อง catch เพื่อแยก "รู้ผล/ไม่รู้ผล" ของ key เท่านั้น ข้อความ error นั้น axios-helper แสดงให้แล้ว
        let response
        let failure = null
        try {
          response = await this.invoiceStore.createPayment(buildPaymentFormData(paymentData, this.paymentKey))
        } catch (err) {
          failure = err
        }

        if (response) {
          this.clearPaymentAttempt()
          if (!addAnother) this.setPaymentFormVisible(false)
          const loaded = await this.reloadForPayment(invoiceNumber)
          if (addAnother) {
            if (loaded && (await this.showNextPayment(paymentData))) return
            this.setPaymentFormVisible(false)
          }
          success(this.paymentMessages().recorded)
          return
        }

        if (!failure || isPaymentOutcomeUnknown(failure)) {
          this.paymentOutcomeUnknown = true
          await this.reloadForPayment(invoiceNumber)
          if (!(await this.finishIfRecorded({ addAnother }))) this.warnOutcomeUnknown()
          return
        }

        const loaded = await this.reloadForPayment(invoiceNumber)

        if (wasUnknown) {
          // 4xx หลังไม่รู้ผล: รายการก่อนหน้าอาจบันทึกไปแล้ว ต้องเห็นใบล่าสุดก่อนทิ้ง key
          if (await this.finishIfRecorded({ previous: true, addAnother })) return
          if (!loaded) {
            this.warnOutcomeUnknown()
            return
          }
        }

        this.clearPaymentAttempt()
      } finally {
        this.savingPayment = false
      }
    },

    // โหลดใบใหม่ล้มเอง (เน็ตยังหลุด) ต้องไม่กระทบสถานะ key/ฟอร์ม
    async reloadForPayment(invoiceNumber) {
      try {
        return await this.reloadPaymentInvoice(invoiceNumber)
      } catch (err) {
        console.error(err)
        return false
      }
    },

    // ผู้ใช้ปิดฟอร์มระหว่างรอ = ไม่เปิดกลับ
    async showNextPayment(recorded) {
      if (!this.isPaymentFormVisible()) return false
      await this.$nextTick()
      return !!this.$refs.paymentForm?.startNextPayment({ payment: recorded.payment, amount: recorded.amount })
    },

    clearPaymentAttempt() {
      this.paymentKey = null
      this.paymentOutcomeUnknown = false
    },

    // เรียกหลังโหลดใบใหม่เสมอ — SweetAlert แสดงทีละใบ จึงแทนที่ popup error ของ axios-helper
    warnOutcomeUnknown() {
      warning(this.paymentMessages().outcomeUnknown)
    },

    // previous = ตรวจพบตอนผู้ใช้กำลังจะทำรายการ ข้อมูลที่เพิ่งกรอกไม่ได้ถูกส่ง จึงต้องเตือนไม่ใช่แจ้งสำเร็จ
    async finishIfRecorded({ previous = false, addAnother = false } = {}) {
      const payments = this.invoiceData?.payments || []
      const recorded = this.paymentKey && payments.find((p) => p.idempotencyKey === this.paymentKey)
      if (!recorded) return false

      this.clearPaymentAttempt()
      const continued = addAnother && (await this.showNextPayment(recorded))
      if (!continued) this.setPaymentFormVisible(false)
      if (previous) warning(this.paymentMessages().previousRecorded)
      // ต้องมี popup เสมอ เพื่อแทน popup error ของ axios-helper ที่ค้างอยู่
      else success(this.paymentMessages().recorded)
      return true
    }
  }
}
