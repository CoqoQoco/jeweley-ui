<template>
  <div>
    <modal
      :showModal="isShow"
      headerVariant="main"
      :isShowActionPart="true"
      @closeModal="closeModal"
    >
      <template #title>
        <span class="title-text-lg d-block">{{
          t(preview ? 'confirmTitle' : 'title', { wo: `${form.wo}-${form.woNumber}` })
        }}</span>
      </template>

      <template #content>
        <UpdatePlanConfirm
          v-if="preview"
          v-model:reason="reason"
          :preview="preview"
          :masters="masters"
          :reasonError="reasonError"
        />

        <form v-show="!preview" id="plan-edit-form" @submit.prevent="onSubmit">
          <SectionCardGeneric v-if="isCompleted" class="completed-notice">
            <div data-testid="completed-notice">
              <i class="bi bi-exclamation-triangle-fill mr-2"></i>{{ completedNotice }}
            </div>
          </SectionCardGeneric>

          <div class="plan-edit-grid">
            <FormFieldGeneric
              :label="$t('view.production.planTracking.mold')"
              :required="true"
              :error="fieldError('mold', 'view.production.planTracking.mold')"
            >
              <AutoCompleteGeneric
                v-model="form.mold"
                inputId="plan-edit-mold"
                :suggestions="modelMold"
                :placeholder="t('moldPlaceholder')"
                :forceSelection="true"
                @complete="onSearchMold"
              />
            </FormFieldGeneric>

            <FormFieldGeneric
              :label="$t('view.production.planTracking.colRequestDate')"
              :required="true"
              :error="fieldError('requestDate', 'view.production.planTracking.colRequestDate')"
            >
              <CalendarGeneric
                v-model="form.requestDate"
                inputId="plan-edit-request-date"
                dateFormat="dd/mm/yy"
                :showIcon="true"
              />
            </FormFieldGeneric>

            <FormFieldGeneric
              :label="$t('view.production.planTracking.customerCode')"
              :required="true"
              :error="fieldError('customerNumber', 'view.production.planTracking.customerCode')"
            >
              <AutoCompleteGeneric
                v-model="form.customerNumber"
                inputId="plan-edit-customer"
                :suggestions="modelCustomer"
                :placeholder="t('customerPlaceholder')"
                :forceSelection="true"
                @complete="onSearchCustomer"
              />
            </FormFieldGeneric>

            <FormFieldGeneric
              :label="$t('view.production.planTracking.customerType')"
              :required="true"
              :error="fieldError('customerType', 'view.production.planTracking.customerType')"
            >
              <DropdownGeneric
                v-model="form.customerType"
                inputId="plan-edit-customer-type"
                :options="masters.customerType.options"
                optionLabel="description"
                optionValue="code"
                :showClear="!!form.customerType"
              />
            </FormFieldGeneric>

            <FormFieldGeneric
              :label="$t('view.production.planView.productName')"
              inputId="plan-edit-product-name"
              :required="true"
            >
              <InputTextGeneric
                id="plan-edit-product-name"
                v-model="form.productName"
                :required="true"
              />
            </FormFieldGeneric>

            <FormFieldGeneric
              :label="$t('view.production.planTracking.colProductCode')"
              inputId="plan-edit-product-number"
              :required="true"
            >
              <InputTextGeneric
                id="plan-edit-product-number"
                v-model="form.productNumber"
                :required="true"
              />
            </FormFieldGeneric>

            <FormFieldGeneric
              :label="$t('view.production.planTracking.productType')"
              :required="true"
              :error="fieldError('productType', 'view.production.planTracking.productType')"
            >
              <DropdownGeneric
                v-model="form.productType"
                inputId="plan-edit-product-type"
                :options="masters.productType.options"
                optionLabel="description"
                optionValue="code"
                :showClear="!!form.productType"
              />
            </FormFieldGeneric>

            <FormFieldGeneric
              :label="$t('view.production.planTracking.colProductQty')"
              inputId="plan-edit-qty"
              :required="true"
            >
              <InputTextGeneric
                id="plan-edit-qty"
                v-model="form.productQty"
                type="number"
                min="1"
                :required="true"
                :disabled="isQtyLocked || isStockStateLoading"
              />
              <span v-if="isQtyLocked" class="d-block" data-testid="qty-locked">
                <i class="bi bi-lock-fill mr-1"></i>{{ qtyLockedText }}
              </span>
            </FormFieldGeneric>

            <FormFieldGeneric
              :label="$t('view.production.planView.unitLabel')"
              inputId="plan-edit-unit"
              :required="true"
            >
              <InputTextGeneric id="plan-edit-unit" v-model="form.productQtyUnit" :required="true" />
            </FormFieldGeneric>

            <FormFieldGeneric :label="$t('view.production.planTracking.goldColor')">
              <DropdownGeneric
                v-model="form.gold"
                inputId="plan-edit-gold"
                :options="masters.gold.options"
                optionLabel="description"
                optionValue="nameEn"
                :placeholder="$t('view.production.planView.selectGold')"
              />
            </FormFieldGeneric>

            <FormFieldGeneric :label="$t('view.production.planTracking.goldType')">
              <DropdownGeneric
                v-model="form.goldSize"
                inputId="plan-edit-gold-size"
                :options="masters.goldSize.options"
                optionLabel="description"
                optionValue="nameEn"
                :placeholder="$t('view.production.planView.selectGoldPercent')"
              />
            </FormFieldGeneric>

            <FormFieldGeneric
              class="full-row"
              :label="$t('view.production.planView.productDetail')"
              inputId="plan-edit-detail"
              :required="true"
            >
              <TextareaGeneric
                id="plan-edit-detail"
                v-model="form.productDetail"
                :rows="2"
                :required="true"
              />
            </FormFieldGeneric>

            <FormFieldGeneric
              class="full-row"
              :label="$t('common.field.remark')"
              inputId="plan-edit-remark"
            >
              <TextareaGeneric id="plan-edit-remark" v-model="form.remark" :rows="2" />
            </FormFieldGeneric>
          </div>
        </form>
      </template>

      <template #action>
        <div v-if="preview" class="d-flex justify-content-end">
          <ButtonGeneric
            variant="outline"
            :label="t('backToEdit')"
            :disabled="isBusy"
            data-testid="back-to-edit"
            @click="backToEdit"
          />
          <ButtonGeneric
            variant="main"
            icon="bi-calendar-check"
            class="ml-2"
            :label="t('confirmSave')"
            :disabled="isBusy"
            data-testid="confirm-save"
            @click="onConfirmSave"
          />
        </div>
        <div v-else class="d-flex justify-content-end">
          <ButtonGeneric variant="outline" :label="$t('common.btn.close')" @click="closeModal" />
          <ButtonGeneric
            variant="main"
            icon="bi-calendar-check"
            class="ml-2"
            type="submit"
            form="plan-edit-form"
            :label="$t('common.btn.save')"
            :disabled="isBusy"
            data-testid="save-plan-header"
          />
        </div>
      </template>
    </modal>
  </div>
</template>

<script>
import { defineAsyncComponent } from 'vue'
import escape from 'lodash/escape'

import api from '@/axios/axios-helper.js'
import { confirmSubmit, success, warning } from '@/services/alert/sweetAlerts.js'
import { formatISOString } from '@/services/utils/dayjs'

import AutoCompleteGeneric from '@/components/prime-vue/AutoCompleteGeneric.vue'
import CalendarGeneric from '@/components/prime-vue/CalendarGeneric.vue'
import DropdownGeneric from '@/components/prime-vue/DropdownGeneric.vue'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import TextareaGeneric from '@/components/generic/TextareaGeneric.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import FormFieldGeneric from '@/components/generic/FormFieldGeneric.vue'
import SectionCardGeneric from '@/components/generic/SectionCardGeneric.vue'

import UpdatePlanConfirm from './update-plan-confirm.vue'
import {
  PLAN_STATUS_COMPLETED,
  buildForm,
  mergeUntouched,
  withCurrentOption
} from '../update-plan-helpers.js'

const modal = defineAsyncComponent(() => import('@/components/modal/modal-view.vue'))

const SAVE_URL = 'ProductionPlan/ProductionPlanUpdateHeader'
const PREVIEW_URL = 'ProductionPlan/ProductionPlanUpdateHeaderPreview'
const REQUIRED_FIELDS = ['mold', 'requestDate', 'customerType', 'productType', 'customerNumber']

export default {
  name: 'UpdatePlanView',

  components: {
    modal,
    AutoCompleteGeneric,
    CalendarGeneric,
    DropdownGeneric,
    InputTextGeneric,
    TextareaGeneric,
    ButtonGeneric,
    FormFieldGeneric,
    SectionCardGeneric,
    UpdatePlanConfirm
  },

  props: {
    isShow: {
      type: Boolean,
      default: false
    },
    modelValue: {
      type: Object,
      required: true,
      default: () => {}
    },
    masterCustomerType: {
      type: Array,
      required: true,
      default: () => []
    },
    masterProductType: {
      type: Array,
      required: true,
      default: () => []
    },
    masterGold: {
      type: Array,
      required: true,
      default: () => []
    },
    masterGoldSize: {
      type: Array,
      required: true,
      default: () => []
    }
  },

  emits: ['fetch', 'closeModal'],

  data() {
    return {
      form: buildForm(this.modelValue),
      original: buildForm(this.modelValue),
      invalidField: null,
      modelMold: [],
      modelCustomer: [],
      stockState: null, // ผล preview ตอนเปิด: ใช้รู้จำนวนที่รับแล้วและการล็อกจำนวน
      isStockStateLoading: false,
      preview: null, // ผล preview ของค่าที่กำลังจะบันทึก = อยู่หน้ายืนยัน
      pendingParams: null,
      reason: '',
      reasonError: '',
      isBusy: false,
      session: 0
    }
  },

  computed: {
    isCompleted() {
      return this.modelValue?.status === PLAN_STATUS_COMPLETED
    },
    completedPlanId() {
      return this.isShow && this.isCompleted ? this.modelValue.id : null
    },
    isQtyLocked() {
      return this.isCompleted && !!this.stockState?.isQtyLocked
    },
    completedNotice() {
      return this.stockState?.receivedQty > 0
        ? this.t('completedReceivedNotice', { count: this.stockState.receivedQty })
        : this.t('completedNotice')
    },
    qtyLockedText() {
      return this.t('qtyLocked', {
        received: this.stockState?.receivedQty,
        total: this.stockState?.receiptQty
      })
    },
    masters() {
      const master = (list, field, key) => ({
        key,
        options: withCurrentOption(
          withCurrentOption(list, this.original[field], key),
          this.form[field],
          key
        )
      })
      return {
        customerType: master(this.masterCustomerType, 'customerType', 'code'),
        productType: master(this.masterProductType, 'productType', 'code'),
        gold: master(this.masterGold, 'gold', 'nameEn'),
        goldSize: master(this.masterGoldSize, 'goldSize', 'nameEn')
      }
    }
  },

  watch: {
    isShow: {
      handler(value) {
        if (value) this.resetForm()
        else this.session++
      },
      immediate: true
    },
    modelValue: {
      handler(value) {
        if (!this.isShow) return
        const next = buildForm(value)
        if (this.original.id !== null && this.original.id !== next.id) {
          this.resetForm()
          return
        }
        this.form = mergeUntouched(this.form, this.original, next)
        this.original = next
      },
      deep: true
    },
    completedPlanId: {
      handler(id) {
        if (id) this.fetchStockState()
      },
      immediate: true
    },
    reason() {
      this.reasonError = ''
    }
  },

  methods: {
    t(key, params) {
      return this.$t(`view.production.planView.editHeader.${key}`, params ?? {})
    },
    fieldError(field, labelKey) {
      return this.invalidField === field && !this.form[field]
        ? this.t('required', { field: this.$t(labelKey) })
        : ''
    },

    // --- controller --- //
    resetForm() {
      this.session++
      this.original = buildForm(this.modelValue)
      this.form = buildForm(this.modelValue)
      this.invalidField = null
      this.stockState = null
      this.isStockStateLoading = false
      this.isBusy = false
      this.backToEdit()
      this.reason = ''
    },
    backToEdit() {
      this.preview = null
      this.pendingParams = null
      this.reasonError = ''
    },
    closeModal() {
      this.$emit('closeModal')
    },
    validateForm() {
      this.invalidField = REQUIRED_FIELDS.find((field) => !this.form[field]) ?? null
      return !this.invalidField
    },
    buildParams(form) {
      return {
        id: form.id,
        wo: form.wo,
        woNumber: form.woNumber,

        mold: form.mold,
        requestDate: form.requestDate ? formatISOString(form.requestDate) : null,

        customerNumber: form.customerNumber,
        customerType: form.customerType || null,

        productQty: Number(form.productQty),
        productQtyUnit: form.productQtyUnit,

        productName: form.productName,
        productNumber: form.productNumber,
        productType: form.productType || null,
        productDetail: form.productDetail,
        remark: form.remark ?? null,

        gold: form.gold || null,
        goldSize: form.goldSize || null
      }
    },
    onSubmit() {
      if (this.isBusy || !this.validateForm()) return

      if (this.isCompleted) {
        this.requestPreview()
        return
      }

      confirmSubmit(`${this.form.wo}-${this.form.woNumber}`, this.t('confirmSubmit'), async () => {
        await this.submit()
      })
    },
    onConfirmSave() {
      if (this.isBusy) return
      if (!this.reason.trim()) {
        this.reasonError = this.t('reasonRequired')
        this.$nextTick(() => document.getElementById('plan-edit-reason')?.focus())
        return
      }
      this.submitCompleted()
    },
    showSaved(res) {
      const unique = (numbers) => [...new Set(numbers)].map((x) => escape(x)).join(', ')
      const list = (title, numbers) =>
        numbers?.length ? [`${title}: ${unique(numbers)}`] : []
      const moldImageChanged =
        res.changes?.some((change) => change.field === 'mold') &&
        res.stocks?.some((stock) => stock.isChanged)
      const lines = [
        this.t('savedNote'),
        ...list(this.t('printLabel'), res.printLabelStockNumbers),
        ...list(this.t('checkPrice'), res.checkPriceStockNumbers),
        ...list(this.t('materialColorNote'), res.materialColorMismatchStockNumbers),
        ...(moldImageChanged ? [this.t('moldImageNote')] : []),
        ...(res.warnings ?? []).map((text) => escape(text)),
        ...(res.isQtyLocked ? [this.t('reloadReceipt')] : [])
      ]
      // รูปแบบเดียวกับ formatValidationErrors ใน sweetAlerts.js
      const items = lines.map((line) => `<div>• ${line}</div>`).join('')
      success(`<div style="text-align: left;">${items}</div>`, '', () => this.$emit('fetch'))
    },

    // --- APIs --- //
    async onSearchMold(e) {
      const param = {
        take: 0,
        skip: 0,
        search: {
          text: e.query ?? null
        }
      }

      const res = await api.jewelry.post('Mold/SearchMold', param)
      if (res) {
        this.modelMold = res.data.map((x) => `${x.code}`)
      }
    },
    async onSearchCustomer(e) {
      const param = {
        take: 0,
        skip: 0,
        search: {
          text: e.query ?? null
        }
      }

      const res = await api.jewelry.post('Customer/SearchCustomer', param)
      if (res) {
        this.modelCustomer = res.data.map((x) => `${x.code}`)
      }
    },
    // ล้มได้โดยฟอร์มยังใช้ต่อ: API ตรวจซ้ำตอน preview/บันทึกอยู่แล้ว
    async fetchStockState() {
      const session = this.session
      // ยังไม่รู้สถานะรับสินค้า = ปิดช่องจำนวนไว้ก่อน เรียกไม่สำเร็จก็เปิด (API กันซ้ำ)
      this.isStockStateLoading = true
      const res = await api.jewelry
        .post(PREVIEW_URL, this.buildParams(this.original), { skipError: true, skipLoading: true })
        .catch(() => null)
      if (session !== this.session) return
      this.isStockStateLoading = false
      if (!res) return

      this.stockState = res
      if (res.isQtyLocked) this.form.productQty = this.original.productQty
    },
    async requestPreview() {
      const session = this.session
      const params = this.buildParams(this.form)
      this.isBusy = true
      const res = await api.jewelry.post(PREVIEW_URL, params).finally(() => {
        this.isBusy = false
      })
      if (!res || session !== this.session) return

      if (!res.changes?.length) {
        warning(this.t('noChangeText'), this.t('noChangeTitle'))
        return
      }
      this.stockState = res
      this.pendingParams = params
      this.preview = res
    },
    async submitCompleted() {
      const session = this.session
      const params = this.pendingParams
      this.isBusy = true
      const res = await api.jewelry
        .post(SAVE_URL, { ...params, reason: this.reason.trim() })
        .catch(() => null)
      if (res) {
        this.isBusy = false
        this.showSaved(res)
        return
      }
      await this.refreshPreview(session, params)
    },
    // บันทึกไม่ผ่าน = ข้อมูลในหน้ายืนยันอาจเก่าแล้ว ดูผลใหม่ก่อนให้กดอีกครั้ง (ไม่บันทึกซ้ำเอง)
    async refreshPreview(session, params) {
      if (session !== this.session) return
      // skipError: กล่อง error ของการบันทึกต้องไม่ถูกทับ
      const next = await api.jewelry
        .post(PREVIEW_URL, params, { skipError: true })
        .catch(() => null)
      if (session !== this.session) return
      this.isBusy = false
      if (!next?.changes?.length) {
        this.backToEdit()
        return
      }
      this.stockState = next
      this.preview = next
    },
    async submit() {
      if (this.isBusy) return
      this.isBusy = true
      const res = await api.jewelry.post(SAVE_URL, this.buildParams(this.form)).finally(() => {
        this.isBusy = false
      })
      if (res) {
        success('', '', () => this.$emit('fetch'))
      }
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/mixin.scss';

.completed-notice {
  margin-bottom: var(--sp-lg);
}

.plan-edit-grid {
  @include form-row-grid(4);
  align-items: start;
}

.full-row {
  grid-column: 1 / -1;
}
</style>
