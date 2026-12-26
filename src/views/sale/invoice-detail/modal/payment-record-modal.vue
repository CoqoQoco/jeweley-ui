<template>
  <div>
    <modal :showModal="isShowModal" @closeModal="closeModal" :width="'700px'">
      <template v-slot:content>
        <div class="payment-record-container">
          <div class="">
            <!-- Modal Header -->
            <div class="title-text-lg-bg">
              <i class="bi bi-cash-coin mr-2"></i>
              <span>{{ $t('view.sale.invoiceDetail.recordPaymentTitle') }}</span>
            </div>

            <div>
              <PaymentReceivedSummary
                v-if="receivedRows.length"
                ref="receivedSummary"
                class="mb-3"
                :title="$t('view.sale.invoiceDetail.receivedSummaryTitle', { count: receivedRows.length })"
                :message="recordedMessage"
                :rows="receivedRows"
              />

              <!-- Payment Information -->
              <div class="filter-container mb-2">
                <div class="title-text-lg mb-2">
                  <i class="bi bi-receipt mr-2"></i>{{ $t('view.sale.invoiceDetail.paymentInfo') }}
                </div>
                <div class="p-3">
                  <!-- Payment Date -->
                  <div class="form-group mb-3">
                    <label class="form-label required">
                      <i class="bi bi-calendar-event mr-1"></i>{{ $t('view.sale.invoiceDetail.paymentDate') }}
                    </label>
                    <CalendarGeneric
                      v-model="paymentData.paymentDate"
                      dateFormat="dd/mm/yy"
                      :placeholder="$t('view.sale.invoiceDetail.placeholder.paymentDate')"
                      :showIcon="true"
                      :showButtonBar="true"
                      class="w-100"
                    />
                  </div>

                  <!-- Payment Amount -->
                  <div class="form-group mb-3">
                    <label class="form-label required">
                      <i class="bi bi-currency-exchange mr-1"></i>{{ $t('view.sale.invoiceDetail.amount') }} ({{ invoiceData.currencyUnit || 'THB' }})
                    </label>
                    <div class="amount-input-group">
                      <InputTextGeneric
                        v-model="paymentData.amount"
                        type="number"
                        placeholder="0.00"
                        :step="0.01"
                        :min="0"
                      />
                      <span class="amount-input-group__suffix">{{ invoiceData.currencyUnit || 'THB' }}</span>
                    </div>
                    <small class="form-text text-muted">
                      {{ $t('view.sale.invoiceDetail.remaining') }}: {{ formatNumber(remainingAmount) }}
                      {{ invoiceData.currencyUnit || 'THB' }}
                    </small>
                  </div>

                  <!-- Payment Method -->
                  <div class="form-group mb-3">
                    <label class="form-label required">
                      <i class="bi bi-credit-card mr-1"></i>{{ $t('view.sale.invoiceDetail.paymentMethod') }}
                    </label>
                    <DropdownGeneric
                      ref="methodSelect"
                      v-model="paymentData.paymentMethod"
                      :options="paymentMethods"
                      optionLabel="name"
                      optionValue="value"
                      :placeholder="$t('view.sale.invoiceDetail.placeholder.paymentMethod')"
                      class="w-100"
                    />
                  </div>

                  <!-- Bank Dropdown (Transfer & Cheque) -->
                  <div
                    v-if="paymentData.paymentId === 2 || paymentData.paymentId === 3"
                    class="form-group mb-3"
                  >
                    <label class="form-label required">
                      <i class="bi bi-bank mr-1"></i>{{ $t('view.sale.invoiceDetail.bank') }}
                    </label>
                    <AutoCompleteGeneric
                      :modelValue="selectedBank"
                      :staticOptions="bankList"
                      :useStaticList="true"
                      optionLabel="nameTh"
                      :placeholder="$t('view.sale.invoiceDetail.placeholder.bank')"
                      :forceSelection="true"
                      customClass="bank-ac w-100"
                      @update:modelValue="onBankChange"
                    >
                      <template #option="{ option }">
                        <span>{{ option.nameTh }}</span>
                      </template>
                    </AutoCompleteGeneric>
                  </div>

                  <!-- Branch Input (Cheque only) -->
                  <div v-if="paymentData.paymentId === 3" class="form-group mb-3">
                    <label class="form-label required">
                      <i class="bi bi-geo-alt mr-1"></i>{{ $t('view.sale.invoiceDetail.branch') }}
                    </label>
                    <InputTextGeneric
                      v-model="paymentData.bankBranch"
                      :placeholder="$t('view.sale.invoiceDetail.branch')"
                    />
                  </div>

                  <!-- Reference Number -->
                  <div class="form-group mb-3">
                    <label class="form-label">
                      <i class="bi bi-hash mr-1"></i>{{ $t('view.sale.invoiceDetail.referenceNumber') }}
                    </label>
                    <InputTextGeneric
                      v-model="paymentData.referenceNumber"
                      :placeholder="$t('view.sale.invoiceDetail.referenceNumber')"
                    />
                  </div>

                  <!-- Remark -->
                  <FormFieldGeneric
                    ref="remarkField"
                    class="mb-3"
                    :label="$t('common.field.remark')"
                    :required="remarkRequired"
                    :error="remarkError"
                  >
                    <TextareaGeneric
                      v-model="paymentData.remark"
                      :rows="3"
                      :placeholder="$t(`view.sale.invoiceDetail.placeholder.${remarkRequired ? 'overpayRemark' : 'remark'}`)"
                    />
                  </FormFieldGeneric>
                </div>
              </div>

              <!-- Upload Receipt Image -->
              <div class="filter-container mb-2">
                <div class="title-text-lg mb-2">
                  <i class="bi bi-image mr-2"></i>{{ $t('view.sale.invoiceDetail.paymentEvidence') }}
                </div>
                <div class="p-3">
                  <UploadImage
                    hight="400px"
                    accept=".jpg, .jpeg, .png"
                    :reset="resetUpload"
                    @onImportFile="onUploadImage"
                  />
                  <small class="form-text text-muted mt-2">
                    {{ $t('view.sale.invoiceDetail.imageHint') }}
                  </small>
                </div>
              </div>

              <!-- Info Container -->
              <div class="filter-container-search mb-2">
                <div class="p-2">
                  <div class="d-flex align-items-start">
                    <i class="bi bi-info-circle text-info mr-2 info-icon"></i>
                    <div>
                      <p class="mb-0 info-text">
                        <i class="bi bi-receipt mr-1"></i>Invoice:
                        <strong>{{ invoiceData.invoiceNumber }}</strong>
                      </p>
                      <p class="mb-0 mt-1 info-text">
                        <i class="bi bi-cash-stack mr-1"></i>{{ $t('view.sale.invoiceDetail.invoiceAmount') }}:
                        <strong
                          >{{ formatNumber(invoiceTotal) }}
                          {{ invoiceData.currencyUnit || 'THB' }}</strong
                        >
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Action Buttons -->
              <div class="btn-submit-container mb-2">
                <div class="d-flex justify-content-end">
                  <ButtonGeneric
                    variant="outline"
                    icon="bi-plus-circle"
                    class="mr-2 btn-save-add"
                    :label="$t('view.sale.invoiceDetail.saveAndAddAnother')"
                    :disabled="saving || compressingSlip"
                    @click="onSavePayment(true)"
                  />

                  <ButtonGeneric
                    variant="main"
                    icon="bi-check-circle"
                    class="mr-2"
                    :label="$t('common.btn.save')"
                    :loading="saving || compressingSlip"
                    @click="onSavePayment(false)"
                  />

                  <ButtonGeneric
                    variant="outline"
                    icon="bi-x-circle"
                    :label="$t('common.btn.cancel')"
                    @click="closeModal"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </modal>
  </div>
</template>

<script>
import { defineAsyncComponent } from 'vue'
import CalendarGeneric from '@/components/prime-vue/CalendarGeneric.vue'
import DropdownGeneric from '@/components/prime-vue/DropdownGeneric.vue'
import UploadImage from '@/components/prime-vue/UploadImage.vue'
import AutoCompleteGeneric from '@/components/prime-vue/AutoCompleteGeneric.vue'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import FormFieldGeneric from '@/components/generic/FormFieldGeneric.vue'
import TextareaGeneric from '@/components/generic/TextareaGeneric.vue'
import { warning } from '@/services/alert/sweetAlerts.js'
import { confirmThenSubmit } from '@/composables/useConfirmSubmit.js'
import { useMasterBankStore } from '@/stores/modules/api/master/master-bank-store.js'
import useSlipImage from '@/composables/useSlipImage.js'
import { PAYMENT_METHODS, getPaymentApiName, getReceivedMethodName } from '@/constants/payment-methods.js'
import { roundHalfUp } from '@/services/utils/money.js'
import { evaluateOverpay } from '@/services/utils/payment-overpay.js'
import dayjs from 'dayjs'
import PaymentReceivedSummary from '../components/payment-received-summary.vue'

// value string ที่ v-model ของฟอร์มนี้ใช้ ('credit_card' มี underscore ต่างจาก key ของ constants)
const VALUE_BY_KEY = { cash: 'cash', transfer: 'transfer', cheque: 'cheque', creditCard: 'credit_card' }

const modal = defineAsyncComponent(() => import('@/components/modal/modal-view.vue'))

export default {
  name: 'PaymentRecordModal',

  mixins: [useSlipImage],

  components: {
    PaymentReceivedSummary,
    modal,
    CalendarGeneric,
    DropdownGeneric,
    UploadImage,
    AutoCompleteGeneric,
    InputTextGeneric,
    ButtonGeneric,
    FormFieldGeneric,
    TextareaGeneric
  },

  props: {
    isShowModal: {
      type: Boolean,
      default: false
    },
    invoiceData: {
      type: Object,
      default: () => ({})
    },
    paidAmount: {
      type: Number,
      default: 0
    },
    grandTotalRounded: {
      type: Number,
      default: null
    },
    saving: {
      type: Boolean,
      default: false
    },
    // true = ยังไม่รู้ผลการบันทึกครั้งก่อน ห้ามล้างฟอร์มตอนเปิดใหม่
    keepForm: {
      type: Boolean,
      default: false
    }
  },

  emits: ['close-modal', 'save-payment'],

  data() {
    return {
      masterBankStore: useMasterBankStore(),
      bankList: [],
      selectedBank: null,
      paymentData: {
        paymentDate: new Date(),
        amount: 0,
        paymentMethod: null,
        paymentId: null,
        bankCode: null,
        bankBranch: '',
        referenceNumber: '',
        remark: ''
      },
      // รหัส 5 (เครดิต) recordableAsReceipt=false — ตัดออกจากหน้าบันทึกรับเงิน (ไม่ใช่การรับเงินจริง)
      // เช็ค (รหัส 3) recordableAsReceipt=true ต้องคงไว้ เพราะรับเช็คถือเป็นการรับชำระจริงที่ต้องบันทึก
      paymentMethodsData: PAYMENT_METHODS.filter((m) => m.recordableAsReceipt).map((m) => ({
        value: VALUE_BY_KEY[m.key] || m.key,
        id: m.code,
        key: m.key
      })),
      resetUpload: false,
      showRemarkError: false,
      lastRecorded: null
    }
  },

  computed: {
    // ยอดที่เก็บใน DB คือยอดที่ server ใช้เช็กการรับเกิน — null (ใบเก่า) = server ไม่เช็ก
    storedTotal() {
      const value = this.invoiceData.grandTotalRounded
      return value === null || value === undefined ? null : Number(value)
    },

    invoiceTotal() {
      return this.storedTotal ?? (this.grandTotalRounded || 0)
    },

    receivedAmount() {
      return (Number(this.invoiceData.deposit) || 0) + (this.paidAmount || 0)
    },

    remainingAmount() {
      return roundHalfUp(this.invoiceTotal - this.receivedAmount, 2)
    },

    // server บังคับหมายเหตุเมื่อรับเกินยอดค้างของใบที่มียอดใน DB
    remarkRequired() {
      const amount = roundHalfUp(this.paymentData.amount, 2)
      if (this.storedTotal === null || amount <= 0) return false
      return evaluateOverpay({ total: this.storedTotal, received: this.receivedAmount, amount }).isOver
    },

    remarkError() {
      return this.showRemarkError && this.remarkRequired
        ? this.$t('view.sale.invoiceDetail.validation.overpayRemarkRequired')
        : ''
    },

    receivedRows() {
      return (this.invoiceData.payments || []).map((p) => ({
        method: this.receivedMethodName(p) || '-',
        amount: this.formatNumber(p.amount)
      }))
    },

    recordedMessage() {
      if (!this.lastRecorded) return ''
      return this.$t('view.sale.invoiceDetail.recordedAndRemaining', {
        method: this.receivedMethodName(this.lastRecorded),
        amount: this.formatNumber(this.lastRecorded.amount),
        remaining: this.formatNumber(this.remainingAmount),
        unit: this.invoiceData.currencyUnit || 'THB'
      })
    },

    paymentMethods() {
      return this.paymentMethodsData.map((m) => ({
        ...m,
        name: this.$t(`view.sale.invoiceDetail.paymentMethods.${m.key}`)
      }))
    }
  },

  watch: {
    isShowModal: {
      handler(newVal) {
        if (newVal && !this.keepForm) {
          this.initializePaymentData()
        }
      },
      immediate: true
    },
    'paymentData.remark'(value) {
      if (value?.trim()) this.showRemarkError = false
    },
    'paymentData.paymentMethod': {
      handler(newValue) {
        const selected = this.paymentMethodsData.find((m) => m.value === newValue)
        this.paymentData.paymentId = selected ? selected.id : null
        this.paymentData.bankCode = null
        this.paymentData.bankBranch = ''
        this.selectedBank = null
      }
    }
  },

  async mounted() {
    const response = await this.masterBankStore.fetchBankList()
    this.bankList = response || []
  },

  methods: {
    initializePaymentData() {
      this.paymentData = {
        paymentDate: new Date(),
        amount: this.remainingAmount > 0 ? this.remainingAmount : 0,
        paymentMethod: null,
        paymentId: null,
        bankCode: null,
        bankBranch: '',
        referenceNumber: '',
        remark: ''
      }
      this.selectedBank = null
      this.clearSlip()
      // UploadImage ล้างตัวเองเมื่อค่า reset เปลี่ยนเท่านั้น
      this.resetUpload = !this.resetUpload
      this.showRemarkError = false
      this.lastRecorded = null
    },

    // เรียกหลังบันทึกด้วยปุ่ม "บันทึกและเพิ่มอีกประเภท" — คืน false เมื่อครบยอดแล้ว
    startNextPayment(recorded) {
      if (this.remainingAmount <= 0) return false
      this.initializePaymentData()
      this.lastRecorded = recorded
      this.$nextTick(() => {
        this.$refs.receivedSummary?.$el?.scrollIntoView?.({ block: 'nearest' })
        // preventScroll: บรรทัดยืนยันด้านบนต้องยังอยู่ในจอ
        this.$refs.methodSelect?.$el?.querySelector?.('[role="combobox"]')?.focus({ preventScroll: true })
      })
      return true
    },

    receivedMethodName(payment) {
      return getReceivedMethodName(payment, (key) => this.$t(`view.sale.invoiceDetail.paymentMethods.${key}`))
    },

    formatDate(date) {
      if (!date) return '-'
      return dayjs(date).format('DD/MM/YYYY')
    },

    formatNumber(value) {
      if (!value && value !== 0) return '0.00'
      return Number(value).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })
    },

    async onUploadImage(file) {
      if (!file) return

      if ((await this.compressSlip(file)) === 'failed') {
        this.resetUpload = !this.resetUpload
        warning(this.$t('view.sale.invoiceDetail.validation.compressError'))
      }
    },

    onBankChange(value) {
      if (value && typeof value === 'object') {
        this.selectedBank = value
        this.paymentData.bankCode = value.code
      } else {
        this.selectedBank = null
        this.paymentData.bankCode = null
      }
    },

    closeModal() {
      this.$emit('close-modal')
    },

    async onSavePayment(addAnother = false) {
      if (this.saving || this.compressingSlip) return

      if (this.slipFailed) {
        this.confirmWithoutSlip(
          this.$t('view.sale.invoiceDetail.validation.slipUnusableConfirm'),
          this.$t('view.sale.invoiceDetail.validation.slipUnusableTitle'),
          () => this.onSavePayment(addAnother)
        )
        return
      }

      if (!this.paymentData.paymentDate) {
        warning(this.$t('view.sale.invoiceDetail.validation.paymentDateRequired'), this.$t('common.label.incompleteData'))
        return
      }

      const amount = roundHalfUp(this.paymentData.amount, 2)
      if (amount <= 0) {
        warning(this.$t('view.sale.invoiceDetail.validation.amountRequired'), this.$t('common.label.incompleteData'))
        return
      }

      if (!this.paymentData.paymentMethod) {
        warning(this.$t('view.sale.invoiceDetail.validation.paymentMethodRequired'), this.$t('common.label.incompleteData'))
        return
      }

      if (
        (this.paymentData.paymentId === 2 || this.paymentData.paymentId === 3) &&
        !this.paymentData.bankCode
      ) {
        warning(this.$t('view.sale.invoiceDetail.validation.bankRequired'), this.$t('common.label.incompleteData'))
        return
      }

      if (this.paymentData.paymentId === 3 && !this.paymentData.bankBranch) {
        warning(this.$t('view.sale.invoiceDetail.validation.branchRequired'), this.$t('common.label.incompleteData'))
        return
      }

      const overpay = evaluateOverpay({
        total: this.invoiceTotal,
        received: this.receivedAmount,
        amount
      })

      if (!overpay.isOver) {
        this.emitSavePayment(amount, false, addAnother)
        return
      }

      const unit = this.invoiceData.currencyUnit || 'THB'
      const enforced = this.storedTotal !== null

      if (enforced && overpay.exceedsLimit) {
        warning(
          this.$t('view.sale.invoiceDetail.validation.overpayLimitExceeded', {
            max: this.formatNumber(overpay.maxAmount),
            unit
          })
        )
        return
      }

      if (enforced && !this.paymentData.remark?.trim()) {
        this.showRemarkError = true
        this.focusRemark()
        return
      }

      confirmThenSubmit(
        this.$t('view.sale.invoiceDetail.confirmOverpayMsg', {
          amount: this.formatNumber(amount),
          outstanding: this.formatNumber(Math.max(0, this.remainingAmount)),
          unit
        }),
        this.$t('view.sale.invoiceDetail.confirmOverpayTitle'),
        () => this.emitSavePayment(amount, enforced, addAnother)
      )
    },

    focusRemark() {
      this.$nextTick(() => {
        const textarea = this.$refs.remarkField?.$el?.querySelector?.('textarea')
        textarea?.focus()
        textarea?.scrollIntoView?.({ block: 'center' })
      })
    },

    emitSavePayment(amount, allowOverpay, addAnother) {
      const normalizedDate = new Date(this.paymentData.paymentDate)
      normalizedDate.setHours(0, 0, 0, 0)

      const paymentDataToEmit = {
        invoiceNumber: this.invoiceData.invoiceNumber,
        paymentDate: normalizedDate,
        amount,
        allowOverpay,
        payment: this.paymentData.paymentId,
        // paymentName ต้องมาจาก getPaymentApiName(code) เสมอ ห้ามใช้ label ที่แปลด้วย $t
        // กันข้อความ UI หลุดลงคอลัมน์ paymant_name ใน DB
        paymentName: getPaymentApiName(this.paymentData.paymentId),
        bankCode: this.paymentData.bankCode || null,
        bankBranch: this.paymentData.bankBranch || null,
        referenceNumber: this.paymentData.referenceNumber || null,
        remark: this.paymentData.remark || null,
        receiptImage: this.compressedImage,
        addAnother
      }

      this.$emit('save-payment', paymentDataToEmit)
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form';

.payment-record-container {
  // Component-specific styles only
}

.amount-input-group {
  position: relative;
  display: flex;
  align-items: center;

  :deep(.form-control) {
    padding-right: calc(var(--sp-2xl) + 24px);
  }

  &__suffix {
    position: absolute;
    right: var(--sp-md);
    font-weight: 700;
    color: var(--base-font-color);
    font-size: var(--fs-sm);
    pointer-events: none;
  }
}

.info-icon {
  font-size: var(--fs-lg);
}

.info-text {
  font-size: var(--fs-sm);
  color: #6c757d;
}

.form-label {
  font-weight: 600;
  color: var(--base-sub-color);
  margin-bottom: 0.5rem;
  display: block;

  i {
    color: var(--base-font-color);
  }

  &.required::after {
    content: ' *';
    color: var(--base-red);
  }
}

.form-control,
select.form-control,
textarea.form-control {
  border: 1px solid #ced4da;
  border-radius: 4px;
  padding: 0.5rem 0.75rem;
  font-size: var(--base-font-size);

  &:focus {
    border-color: var(--base-green);
    box-shadow: 0 0 0 0.2rem rgba(3, 131, 135, 0.25);
    outline: none;
  }
}

.form-text {
  display: block;
  margin-top: 0.25rem;
  font-size: 0.875rem;
}

// Bank AutoComplete full width
:deep(.bank-ac) {
  width: 100%;

  .p-autocomplete-input {
    width: 100%;
    border: 1px solid #ced4da;
    border-radius: 4px;
    padding: 0.5rem 0.75rem;
    font-size: var(--base-font-size);

    &:focus {
      border-color: var(--base-green);
      box-shadow: 0 0 0 0.2rem rgba(3, 131, 135, 0.25);
      outline: none;
    }
  }
}

// PrimeVue Calendar full width
:deep(.p-calendar) {
  width: 100%;

  .p-inputtext {
    width: 100%;
    border: 1px solid #ced4da;
    border-radius: 4px;
    padding: 0.5rem 0.75rem;
    font-size: var(--base-font-size);

    &:focus {
      border-color: var(--base-green);
      box-shadow: 0 0 0 0.2rem rgba(3, 131, 135, 0.25);
      outline: none;
    }
  }
}

</style>
