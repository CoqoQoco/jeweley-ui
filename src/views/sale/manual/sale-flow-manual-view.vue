<template>
  <StepManualGeneric
    :isShow="isShow"
    :title="$t('view.sale.saleFlowManual.title')"
    :sections="sections"
    :initialSection="initialSection"
    :nextLabel="nextLabel"
    @closeModal="$emit('closeModal')"
  />
</template>

<script>
import StepManualGeneric from '@/components/generic/StepManualGeneric.vue'

import imgCreate from '@/assets/manuals/sale-flow/01-create.png'
import imgQuotation from '@/assets/manuals/sale-flow/02-quotation.png'
import imgCurrency from '@/assets/manuals/sale-flow/03-currency.png'
import imgCustomer from '@/assets/manuals/sale-flow/04-customer.png'
import imgProduct from '@/assets/manuals/sale-flow/05-product.png'
import imgSaveDraft from '@/assets/manuals/sale-flow/06-save-draft.png'
import imgConfirmInvoice from '@/assets/manuals/sale-flow/07-confirm-invoice.png'
import imgSelectItems from '@/assets/manuals/sale-flow/08-select-items.png'
import imgVatTotal from '@/assets/manuals/sale-flow/09-vat-total.png'
import imgPayment from '@/assets/manuals/sale-flow/10-payment.png'
import imgCreateInvoice from '@/assets/manuals/sale-flow/11a-create-invoice.png'
import imgOpenInvoice from '@/assets/manuals/sale-flow/11b-open-invoice.png'
import imgRecordPayment from '@/assets/manuals/sale-flow/12a-record-payment.png'
import imgPaymentForm from '@/assets/manuals/sale-flow/12b-payment-form.png'
import imgPrint from '@/assets/manuals/sale-flow/13-print.png'
import imgPaperPrinter from '@/assets/manuals/sale-flow/14-paper-printer.png'
import imgPreviewPrint from '@/assets/manuals/sale-flow/15-preview-print.png'

export default {
  name: 'SaleFlowManualView',

  components: { StepManualGeneric },

  props: {
    isShow: {
      type: Boolean,
      default: false
    },
    initialSection: {
      type: String,
      default: 'order'
    }
  },

  emits: ['closeModal'],

  computed: {
    sections() {
      return [
        {
          key: 'order',
          label: this.$t('view.sale.saleFlowManual.section.order'),
          steps: [
            this.step('create', imgCreate),
            this.step('quotation', imgQuotation, true),
            this.step('currency', imgCurrency, true),
            this.step('customer', imgCustomer),
            this.step('product', imgProduct),
            this.step('saveDraft', imgSaveDraft)
          ]
        },
        {
          key: 'invoice',
          label: this.$t('view.sale.saleFlowManual.section.invoice'),
          steps: [
            this.step('confirmInvoice', imgConfirmInvoice),
            this.step('selectItems', imgSelectItems),
            this.step('vatTotal', imgVatTotal, true),
            this.step('payment', imgPayment, true),
            this.step('openInvoice', [imgCreateInvoice, imgOpenInvoice]),
            this.step('recordPayment', [imgRecordPayment, imgPaymentForm], true)
          ]
        },
        {
          key: 'tax',
          label: this.$t('view.sale.saleFlowManual.section.tax'),
          steps: [
            this.step('print', imgPrint),
            this.step('paperPrinter', imgPaperPrinter, true),
            this.step('previewPrint', imgPreviewPrint)
          ]
        }
      ]
    }
  },

  methods: {
    nextLabel(next) {
      return this.$t('view.sale.saleFlowManual.next', { section: next.label, step: next.number })
    },

    step(name, images, hasWarning = false) {
      const prefix = `view.sale.saleFlowManual.step.${name}`
      return {
        title: this.$t(`${prefix}.title`),
        desc: this.$t(`${prefix}.desc`),
        images: [].concat(images),
        warning: hasWarning ? this.$t(`${prefix}.warning`) : ''
      }
    }
  }
}
</script>
