<template>
  <div class="invoice-form-section">
    <!-- Header -->
    <div class="form-section-header">
      <i class="bi bi-file-earmark-check"></i>
      {{ $t('view.mobile.sale.invoiceFormTitle') }}
    </div>

    <!-- DK Invoice Number -->
    <div class="info-card mobile-mt-2">
      <div class="card-header">
        <i class="bi bi-hash"></i>
        <span>{{ $t('view.mobile.sale.invoiceNoSection') }}</span>
      </div>
      <div class="card-body">
        <InputTextGeneric
          v-model="dkInvoiceNumber"
          :placeholder="$t('view.mobile.sale.invoiceNoPlaceholder')"
          autocomplete="off"
          :trim="true"
        />
      </div>
    </div>

    <!-- Item Selection -->
    <div class="info-card mobile-mt-2">
      <div class="card-header">
        <i class="bi bi-box-seam"></i>
        <span>{{ $t('view.mobile.sale.invoiceItemsSection') }}</span>
        <span class="header-badge">{{ selectedItems.length }}/{{ availableItems.length }}</span>
      </div>
      <div class="card-body">
        <!-- Select All -->
        <label class="select-all-row" @click.prevent="toggleSelectAll">
          <input
            type="checkbox"
            :checked="isAllSelected"
            :disabled="availableItems.length === 0"
          />
          <span>{{ $t('view.mobile.sale.invoiceSelectAll', { count: availableItems.length }) }}</span>
        </label>

        <div v-if="availableItems.length === 0" class="summary-row">
          <span class="summary-label">{{ $t('view.mobile.sale.invoiceNoAvailableItems') }}</span>
        </div>

        <!-- Item Cards with Checkbox -->
        <div
          v-for="(item, index) in availableItems"
          :key="item.lineKey || `${item.stockNumber}-${index}`"
          class="selectable-item"
          :class="{ selected: selectedItems.includes(selectionKey(item)) }"
          @click="toggleItem(item)"
        >
          <input
            type="checkbox"
            :checked="selectedItems.includes(selectionKey(item))"
            @click.stop
            @change="toggleItem(item)"
          />
          <div class="item-content">
            <div class="item-main">
              <span class="item-number">{{ item.stockNumberOrigin || item.stockNumber }}</span>
              <span v-if="item.stockNumberOrigin" class="item-new-code">{{ item.stockNumber }}</span>
              <span v-if="item.description" class="item-desc">{{ item.description }}</span>
            </div>
            <div class="item-price-info">
              <span class="item-price-thb">{{ formatCurrency(getAppraisalPrice(item)) }} {{ $t('view.mobile.sale.itemCostUnit') }}</span>
              <span v-if="canViewMargin && Number(item.discountPercent) > 0" class="item-discount">-{{ item.discountPercent }}%</span>
              <span class="item-qty">x{{ item.qty || 1 }}</span>
            </div>
            <div class="item-total-row">
              <span class="item-total-label">{{ $t('common.field.total') }}</span>
              <span class="item-total-value">{{ formatCurrency(getItemTotalConverted(item)) }} {{ displayCurrency }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Financial Summary -->
    <div class="info-card mobile-mt-2">
      <div class="card-header">
        <i class="bi bi-calculator"></i>
        <span>{{ $t('view.mobile.sale.invoiceSummarySection', { currency: displayCurrency }) }}</span>
      </div>
      <div class="card-body">
        <!-- Subtotal (F.O.B Bangkok) -->
        <div class="summary-row">
          <span class="summary-label">{{ $t('view.mobile.sale.invoiceFob') }}</span>
          <span class="summary-value">{{ formatCurrency(totalSelectedAmount) }}</span>
        </div>

        <!-- Special Discount -->
        <div class="summary-input-row">
          <span class="summary-label">{{ $t('view.mobile.sale.invoiceSpecialDiscount') }}</span>
          <input
            v-model.number="specialDiscount"
            type="number"
            class="form-control summary-input"
            min="0"
            step="0.01"
            placeholder="0.00"
          />
        </div>

        <!-- Special Addition -->
        <div class="summary-input-row">
          <span class="summary-label">{{ $t('view.mobile.sale.invoiceSpecialAddition') }}</span>
          <input
            v-model.number="specialAddition"
            type="number"
            class="form-control summary-input"
            min="0"
            step="0.01"
            placeholder="0.00"
          />
        </div>

        <div class="summary-divider"></div>

        <!-- Total After Discount & Addition -->
        <div class="summary-row bold">
          <span class="summary-label">{{ $t('view.mobile.sale.invoiceAfterAdjust') }}</span>
          <span class="summary-value">{{ formatCurrency(totalAfterDiscountAndAddition) }}</span>
        </div>

        <!-- Freight & Insurance -->
        <div class="summary-input-row">
          <span class="summary-label">{{ $t('view.mobile.sale.invoiceFreight') }}</span>
          <input
            v-model.number="freightAndInsurance"
            type="number"
            class="form-control summary-input"
            min="0"
            step="0.01"
            placeholder="0.00"
          />
        </div>

        <div class="summary-divider"></div>

        <!-- Total Before VAT -->
        <div class="summary-row bold">
          <span class="summary-label">{{ $t('view.mobile.sale.invoiceBeforeVat') }}</span>
          <span class="summary-value">{{ formatCurrency(totalBeforeVat) }}</span>
        </div>

        <!-- VAT -->
        <div class="summary-input-row">
          <span class="summary-label">{{ $t('view.mobile.sale.invoiceVat') }}</span>
          <input
            v-model.number="vatPercent"
            type="number"
            class="form-control summary-input"
            min="0"
            max="100"
            step="0.01"
            placeholder="0"
          />
        </div>

        <div class="summary-row">
          <span class="summary-label">{{ $t('view.mobile.sale.invoiceVatAmount') }}<template v-if="isVatIncluded"> ({{ $t('view.sale.saleOrder.vatIncludedHint') }})</template></span>
          <span class="summary-value">{{ formatCurrency(vatAmount) }}</span>
        </div>

        <div class="summary-divider"></div>

        <!-- Grand Total -->
        <div class="summary-row grand-total">
          <span class="summary-label">{{ $t('view.mobile.sale.invoiceGrandTotal') }}</span>
          <span class="summary-value">{{ formatCurrency(grandTotal) }} {{ displayCurrency }}</span>
        </div>
      </div>
    </div>

    <!-- Payment Info -->
    <div class="info-card mobile-mt-2">
      <div class="card-header">
        <i class="bi bi-credit-card"></i>
        <span>{{ $t('view.mobile.sale.invoicePaymentSection') }}</span>
      </div>
      <div class="card-body">
        <!-- Payment Method -->
        <div class="mobile-form-group">
          <label class="form-label">{{ $t('view.mobile.sale.invoicePaymentMethod') }}</label>
          <select v-model="paymentMethod" class="form-control">
            <option v-for="opt in paymentMethodOptions" :key="opt.value" :value="opt.value">
              {{ opt.name }}
            </option>
          </select>
        </div>

        <!-- Payment Days -->
        <div class="mobile-form-group">
          <label class="form-label">{{ $t('view.mobile.sale.invoicePaymentDays') }}</label>
          <input
            v-model.number="paymentDays"
            type="number"
            class="form-control"
            min="0"
            step="1"
            placeholder="0"
            :disabled="paymentMethod === 'cash'"
          />
          <small v-if="paymentMethod === 'cash'" class="form-hint">{{ $t('view.mobile.sale.invoicePaymentCash') }}</small>
        </div>

        <!-- Deposit -->
        <div v-if="hasDepositBalance" class="mobile-form-group">
          <label class="form-label">{{ $t('view.mobile.sale.invoiceDepositApply', { currency: displayCurrency }) }}</label>
          <InputTextGeneric
            type="number"
            :min="0"
            :max="maxDepositApply"
            step="0.01"
            :modelValue="depositApplyAmount"
            @update:modelValue="onDepositApplyInput"
          />
          <small class="form-hint">{{
            $t('view.mobile.sale.invoiceDepositBalanceHint', { balance: formatCurrency(soDepositBalance), currency: displayCurrency })
          }}</small>
        </div>
        <div v-else class="mobile-form-group">
          <label class="form-label">{{ $t('view.mobile.sale.invoiceDepositApply', { currency: displayCurrency }) }}</label>
          <small class="form-hint">{{ $t('view.mobile.sale.invoiceNoDepositBalance') }}</small>
        </div>

        <div class="summary-divider"></div>

        <!-- Remaining -->
        <div class="summary-row bold">
          <span class="summary-label">{{ $t('view.mobile.sale.invoiceRemaining') }}</span>
          <span class="summary-value">{{ formatCurrency(grandTotal - effectiveDepositAmount) }} {{ displayCurrency }}</span>
        </div>
      </div>
    </div>

    <!-- Action Buttons -->
    <div class="action-buttons mobile-mt-3">
      <template v-if="soStale && !isSubmitting">
        <div class="summary-row bold" role="alert">
          <span class="summary-label">
            <i class="bi bi-exclamation-triangle"></i>
            {{ $t('view.mobile.sale.invoiceReloadFailed') }}
          </span>
        </div>
        <button class="mobile-btn mobile-btn-outline" data-test="reload-so" @click="handleReloadSo">
          <i class="bi bi-arrow-clockwise"></i>
          {{ $t('view.mobile.sale.invoiceReloadBtn') }}
        </button>
      </template>
      <button
        class="mobile-btn mobile-btn-success"
        @click="handleCreateInvoice"
        :disabled="selectedItems.length === 0 || isSubmitting || soStale"
      >
        <i class="bi bi-file-earmark-check"></i>
        {{ $t('view.mobile.sale.invoiceCreateBtn', { count: selectedItems.length }) }}
      </button>
      <button class="mobile-btn mobile-btn-outline" :disabled="isSubmitting" @click="$emit('cancel')">
        <i class="bi bi-x-circle"></i>
        {{ $t('common.btn.cancel') }}
      </button>
    </div>
  </div>
</template>

<script>
import { usrSaleOrderApiStore } from '@/stores/modules/api/sale/sale-order-store.js'
import { usrSaleOrderDepositApiStore } from '@/stores/modules/api/sale/sale-order-deposit-store.js'
import { useInvoiceApiStore } from '@/stores/modules/api/sale/invoice-store.js'
import { success, error, warning } from '@/services/alert/sweetAlerts.js'
import { confirmThenSubmit } from '@/composables/useConfirmSubmit.js'
import { PAYMENT_METHODS, MOBILE_SALE_PAYMENT_LABEL_KEYS, getPaymentApiName } from '@/constants/payment-methods.js'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import { computeInvoiceTotals, convertedUnitPrice, lineAmount, vatIncludedRowEx, willBeVatIncluded } from '@/services/utils/money.js'
import { hasMarginAccess } from '@/services/permission/margin-access.js'

// value string ที่ v-model ของฟอร์มนี้ใช้ ('credit_card'/'credit_term' มี underscore ต่างจาก key ของ constants)
const VALUE_BY_KEY = {
  cash: 'cash',
  transfer: 'transfer',
  cheque: 'cheque',
  creditCard: 'credit_card',
  alipay: 'alipay',
  credit: 'credit_term'
}

const RELOAD_FAILED = Symbol('reload-failed')

export default {
  name: 'InvoiceCreationForm',

  components: {
    InputTextGeneric
  },

  props: {
    soData: {
      type: Object,
      required: true
    },
    stockItems: {
      type: Array,
      default: () => []
    },
    // โหลด SO ใหม่แบบไม่ unmount ฟอร์ม คืน true เมื่อสำเร็จ — ไม่สำเร็จ parent ตั้ง soStale
    reloadSo: {
      type: Function,
      default: () => Promise.resolve(false)
    },
    soStale: {
      type: Boolean,
      default: false
    }
  },

  emits: ['invoice-created', 'cancel'],

  setup() {
    const saleOrderStore = usrSaleOrderApiStore()
    const invoiceStore = useInvoiceApiStore()
    const depositStore = usrSaleOrderDepositApiStore()
    return { saleOrderStore, invoiceStore, depositStore }
  },

  data() {
    return {
      selectedItems: [],
      specialDiscount: 0,
      specialAddition: 0,
      freightAndInsurance: 0,
      vatPercent: 0,
      soDepositBalance: 0,
      depositApplyAmount: 0,
      depositApplyTouched: false,
      paymentMethod: 'cash',
      paymentDays: 0,
      dkInvoiceNumber: null,
      isSubmitting: false
    }
  },

  computed: {
    canViewMargin() {
      return hasMarginAccess()
    },

    // สร้างจาก PAYMENT_METHODS ผ่าน $t เสมอ (ห้าม hardcode ภาษาไทยตรงๆ) — value ยังคงรูปแบบเดิม (มี underscore)
    // เพื่อไม่กระทบ v-model/paymentDays disabled ที่ผูกกับ 'cash' อยู่แล้ว
    paymentMethodOptions() {
      return PAYMENT_METHODS.map((m) => ({
        name: this.$t(`view.mobile.sale.${MOBILE_SALE_PAYMENT_LABEL_KEYS[m.key]}`),
        value: VALUE_BY_KEY[m.key],
        id: m.code
      }))
    },

    currencyRate() {
      return Number(this.soData?.currencyRate) || 1
    },

    displayCurrency() {
      return this.soData?.currencyUnit || 'THB'
    },

    availableItems() {
      return this.stockItems.filter(item => item.stockNumber && !item.isInvoice)
    },

    isAllSelected() {
      return this.availableItems.length > 0 && this.selectedItems.length === this.availableItems.length
    },

    selectedStockItemsForTotals() {
      return this.availableItems.filter(item => this.selectedItems.includes(this.selectionKey(item)))
    },

    // THB && VAT = 0 → server จะตั้งใบนี้เป็น vatIncluded (ราคารวม VAT แล้ว) — preview ต้องใช้กติกาเดียวกัน
    isVatIncluded() {
      return willBeVatIncluded({ currencyUnit: this.displayCurrency, currencyRate: this.currencyRate, vat: this.vatPercent })
    },

    // ยอดรวมของรายการที่เลือก — ต้องคิดจากตัวกลาง computeInvoiceTotals เพื่อให้ตรงกับยอดที่ server เก็บและใบ PDF
    documentTotals() {
      return computeInvoiceTotals(this.selectedStockItemsForTotals, {
        vatIncluded: this.isVatIncluded,
        currencyRate: this.currencyRate,
        currencyUnit: this.displayCurrency,
        specialDiscount: this.specialDiscount,
        specialAddition: this.specialAddition,
        freight: this.freightAndInsurance,
        vatPercent: this.vatPercent
      })
    },

    // ยอดรวมสินค้าที่เลือก (แปลงสกุลเงินแล้ว)
    totalSelectedAmount() {
      return Number(this.documentTotals.subTotal) || 0
    },

    // ยอดรวมหลังหักส่วนลดพิเศษและเพิ่มส่วนพิเศษ
    totalAfterDiscountAndAddition() {
      return this.totalSelectedAmount - this.documentTotals.specialDiscount + this.documentTotals.specialAddition
    },

    // ยอดรวมก่อน VAT (รวม Freight & Insurance)
    totalBeforeVat() {
      return this.totalAfterDiscountAndAddition + this.documentTotals.freight
    },

    // คำนวณ VAT
    vatAmount() {
      return this.documentTotals.vatAmount
    },

    // ยอดรวมสุดท้าย — ปัดครึ่งขึ้นเป็นจำนวนเต็มเสมอ ให้ตรงกับยอดที่พิมพ์บนใบแจ้งหนี้
    grandTotal() {
      return this.documentTotals.grandTotalRounded
    },

    hasDepositBalance() {
      return this.soDepositBalance > 0
    },

    maxDepositApply() {
      return Math.max(0, Math.min(this.soDepositBalance, this.grandTotal))
    },

    // หักมัดจำได้เฉพาะยอดที่บันทึกไว้ในใบสั่งขาย — ไม่มีมัดจำคงเหลือ = 0 เสมอ
    effectiveDepositAmount() {
      return this.hasDepositBalance ? this.depositApplyAmount || 0 : 0
    }
  },

  watch: {
    availableItems(items) {
      this.selectedItems = this.selectedItems.filter(key =>
        items.some(item => this.selectionKey(item) === key)
      )
    },

    maxDepositApply(newMax) {
      if (!this.hasDepositBalance) return
      if (!this.depositApplyTouched || this.depositApplyAmount > newMax) {
        this.depositApplyAmount = newMax
      }
    }
  },

  async mounted() {
    // Auto-select all available items
    this.selectedItems = this.availableItems.map(this.selectionKey)
    // Pre-fill special fields from SO data
    this.specialDiscount = Number(this.soData?.specialDiscount) || 0
    this.specialAddition = Number(this.soData?.specialAddition) || 0
    this.freightAndInsurance = Number(this.soData?.freight) || 0
    this.vatPercent = Number(this.soData?.vat) || 0
    await this.loadDepositBalance()
  },

  methods: {
    async loadDepositBalance() {
      const soNumber = this.soData?.soNumber
      if (!soNumber) {
        this.soDepositBalance = 0
        this.depositApplyAmount = 0
        return
      }
      const res = await this.depositStore.fetchList({ soNumber })
      this.soDepositBalance = res?.balance || 0
      this.depositApplyAmount = this.soDepositBalance > 0 ? this.maxDepositApply : 0
    },

    // ยอดที่ผู้ใช้พิมพ์คงไว้ — watcher maxDepositApply ลดให้เมื่อเกินยอดใหม่
    async refreshDepositBalance() {
      const soNumber = this.soData?.soNumber
      if (!soNumber) return

      const res = await this.depositStore.fetchList({ soNumber })
      // store คืนยอด 0 ทั้งหมดเมื่อโหลดล้ม — คงยอดเดิมไว้
      if (!res || (!res.balance && !res.totalReceived && this.soDepositBalance > 0)) return
      this.soDepositBalance = res.balance || 0
    },

    // บรรทัดที่ไม่มี lineKey แยกกันไม่ได้ในฐานข้อมูล จึงเลือกตามเลขสินค้าเหมือนเดิม
    selectionKey(item) {
      return item.lineKey || item.stockNumber
    },

    onDepositApplyInput(val) {
      this.depositApplyTouched = true
      const num = Number(val) || 0
      this.depositApplyAmount = Math.min(Math.max(num, 0), this.maxDepositApply)
    },

    getAppraisalPrice(item) {
      return Number(item.appraisalPrice) || Number(item.price) || 0
    },

    // ราคารวมต่อรายการ (แปลงสกุลเงินแล้ว)
    getItemTotalConverted(item) {
      const shapedItem = {
        appraisalPrice: this.getAppraisalPrice(item),
        discountPercent: item.discountPercent,
        qty: Number(item.qty) || 1
      }
      if (this.isVatIncluded) return vatIncludedRowEx(shapedItem)
      return lineAmount(shapedItem, this.currencyRate, this.displayCurrency)
    },

    toggleSelectAll() {
      if (this.isAllSelected) {
        this.selectedItems = []
      } else {
        this.selectedItems = this.availableItems.map(this.selectionKey)
      }
    },

    toggleItem(item) {
      const key = this.selectionKey(item)
      const index = this.selectedItems.indexOf(key)
      if (index > -1) {
        this.selectedItems.splice(index, 1)
      } else {
        this.selectedItems.push(key)
      }
    },

    handleCreateInvoice() {
      if (this.isSubmitting || this.soStale) return

      if (this.selectedItems.length === 0) {
        warning(this.$t('view.mobile.sale.invoiceWarnSelectItems'))
        return
      }

      confirmThenSubmit(
        this.$t('view.mobile.sale.invoiceConfirmMsg', { count: this.selectedItems.length }),
        this.$t('view.mobile.sale.invoiceConfirmTitle'),
        async () => {
          await this.createInvoice()
        }
      )
    },

    async handleReloadSo() {
      this.isSubmitting = true
      try {
        await this.reloadSoAndDeposit()
      } finally {
        this.isSubmitting = false
      }
    },

    async reloadSoAndDeposit() {
      await this.reloadSo()
      await this.refreshDepositBalance()
    },

    async createInvoice() {
      if (this.isSubmitting || this.soStale) return

      const selectedStockItems = this.selectedStockItemsForTotals
      if (selectedStockItems.length === 0) return

      this.isSubmitting = true
      try {
        let invoiceResult = null
        try {
          invoiceResult = await this.confirmAndCreate(selectedStockItems)
        } catch (err) {
          // error จาก API ถูกแสดงโดย axios-helper แล้ว
          if (!err?.handledByAxios) error(this.$t('view.mobile.sale.invoiceErrCreate'))
        }

        // โหลด SO หลังยืนยันล้ม — ฟอร์มล็อกอยู่ ให้ผู้ใช้กดโหลดใหม่เอง
        if (invoiceResult === RELOAD_FAILED) return

        if (!invoiceResult) {
          // ยืนยันสินค้าอาจสำเร็จไปแล้ว — ต้องได้สถานะล่าสุดก่อนให้กดซ้ำ
          await this.reloadSoAndDeposit()
          return
        }

        const invoiceNumber = invoiceResult.invoiceNumber || invoiceResult
        success(this.$t('view.mobile.sale.invoiceSuccessMsg', { number: invoiceNumber }), this.$t('view.mobile.sale.invoiceSuccessTitle'))
        this.$emit('invoice-created', invoiceResult)
      } finally {
        this.isSubmitting = false
      }
    },

    async confirmAndCreate(items) {
      let selectedStockItems = items

      // Confirm unconfirmed items first
      const unconfirmedItems = selectedStockItems.filter(item => !item.isConfirm)
      if (unconfirmedItems.length > 0) {
        const confirmResult = await this.saleOrderStore.confirmStockItems({
          soNumber: this.soData.soNumber,
          stockItems: unconfirmedItems.map(item => ({
            id: item.id || null,
            ...(item.lineKey ? { lineKey: item.lineKey } : {}),
            stockNumber: item.stockNumber,
            productNumber: item.productNumber || '',
            qty: Number(item.qty) || 1,
            appraisalPrice: Number(item.appraisalPrice) || Number(item.price) || 0,
            discount: Number(item.discountPercent) || 0,
            isConfirm: true,
            confirmedAt: new Date().toISOString()
          }))
        })

        if (!confirmResult) {
          error(this.$t('view.mobile.sale.invoiceErrConfirmStock'))
          return null
        }

        // saleOrderProductId ของบรรทัดที่เพิ่งยืนยันได้จาก SaleOrder/Get เท่านั้น
        if (!(await this.reloadSo())) return RELOAD_FAILED
        await this.$nextTick()

        // รายการที่เลือกเปลี่ยนไปจากที่ผู้ใช้กดยืนยัน = ไม่ออกใบ
        if (this.selectedStockItemsForTotals.length !== selectedStockItems.length) {
          error(this.$t('view.mobile.sale.invoiceErrCreate'))
          return null
        }
        selectedStockItems = this.selectedStockItemsForTotals
      }

      // API รับ saleOrderProductId ครบทุกบรรทัดหรือไม่ส่งเลย
      const allHaveSaleOrderProductId = selectedStockItems.every(item => item.saleOrderProductId)
      if (!allHaveSaleOrderProductId) {
        console.warn('[invoice-creation-form] missing saleOrderProductId — Invoice/Create matches by stockNumber')
      }

      const currencyUnit = this.soData.currencyUnit || 'THB'
      const currencyRate = this.currencyRate

      const invoiceItems = selectedStockItems.map(item => {
        const appraisalPrice = Number(item.appraisalPrice) || Number(item.price) || 0
        const discountPercent = Number(item.discountPercent) || 0
        const priceAfterDiscount = appraisalPrice * (1 - discountPercent / 100)
        const convertedPrice = convertedUnitPrice(
          { appraisalPrice, discountPercent },
          currencyRate,
          currencyUnit
        )

        return {
          stockNumber: item.stockNumber,
          stockNumberOrigin: item.stockNumberOrigin || item.stockNumber,
          id: item.id || null,
          ...(allHaveSaleOrderProductId ? { saleOrderProductId: item.saleOrderProductId } : {}),
          priceOrigin: appraisalPrice,
          currencyUnit: currencyUnit,
          currencyRate: currencyRate,
          markup: Number(this.soData?.markup) || 0,
          discount: discountPercent,
          goldRate: Number(this.soData?.goldRate) || 0,
          remark: '',
          netPrice: String(convertedPrice),
          priceDiscount: priceAfterDiscount,
          priceAfterCurrencyRate: convertedPrice,
          qty: Number(item.qty) || 1
        }
      })

      const paymentOption = this.paymentMethodOptions.find(pm => pm.value === this.paymentMethod)

      const invoiceResult = await this.invoiceStore.fetchCreate({
        formValue: {
          soNumber: this.soData.soNumber,
          dkInvoiceNumber: this.dkInvoiceNumber || null,
          customerCode: this.soData.customerCode || null,
          customerName: this.soData.customerName || null,
          customerAddress: this.soData.customerAddress || '',
          customerTel: this.soData.customerTel || '',
          customerEmail: this.soData.customerEmail || '',
          customerRemark: '',
          currencyUnit: currencyUnit,
          currencyRate: currencyRate,
          deliveryDate: null,
          deposit: this.effectiveDepositAmount,
          ...(this.hasDepositBalance ? { depositApplyAmount: this.effectiveDepositAmount } : {}),
          specialDiscount: this.specialDiscount || 0,
          specialAddition: this.specialAddition || 0,
          freightAndInsurance: this.freightAndInsurance || 0,
          vat: this.vatPercent || 0,
          goldRate: Number(this.soData?.goldRate) || 0,
          markup: Number(this.soData?.markup) || 0,
          payment: paymentOption?.id || 1,
          // paymentName ต้องมาจาก getPaymentApiName(code) เสมอ ห้ามใช้ label ที่แปลด้วย $t
          // และห้าม fallback เป็นข้อความไทย hardcode — กันข้อความ UI หลุดลงคอลัมน์ paymant_name ใน DB
          paymentName: getPaymentApiName(paymentOption?.id || 1),
          paymentDay: this.paymentDays || 0,
          priority: this.soData.priority || 'mobile',
          refQuotation: this.soData?.refQuotation || '',
          remark: this.soData.remark || '',
          items: invoiceItems
        }
      })

      if (!invoiceResult) {
        error(this.$t('view.mobile.sale.invoiceErrCreate'))
      }
      return invoiceResult
    },

    formatCurrency(value) {
      if (value === null || value === undefined) return '0.00'
      return new Intl.NumberFormat('th-TH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(Number(value))
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/responsive-style/mobile';

.invoice-form-section {
  padding-bottom: calc(20px + env(safe-area-inset-bottom, 0px));
}

.form-section-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--base-font-color);

  i {
    font-size: 1.2rem;
  }
}

// ==================== Info Card ====================
.info-card {
  background: var(--color-card-bg);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: #f8f9fa;
  border-bottom: 1px solid var(--color-border);
  font-weight: 600;
  color: var(--base-font-color);
  font-size: 0.95rem;

  i {
    font-size: 1.1rem;
  }

  .header-badge {
    margin-left: auto;
    padding: 2px 10px;
    border-radius: var(--radius-lg);
    font-size: 0.75rem;
    font-weight: 600;
    background: var(--base-font-color);
    color: white;
  }
}

.card-body {
  padding: var(--sp-lg);
}

// ==================== Item Selection ====================
.select-all-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: #f8f9fa;
  border-radius: 8px;
  margin-bottom: 12px;
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 500;
  color: #333;

  input[type='checkbox'] {
    width: 18px;
    height: 18px;
    accent-color: var(--base-font-color);
    cursor: pointer;
  }
}

.selectable-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px;
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.15s ease;

  &:last-child {
    margin-bottom: 0;
  }

  &.selected {
    border-color: var(--base-font-color);
    background: rgba(146, 19, 19, 0.03);
  }

  input[type='checkbox'] {
    width: 18px;
    height: 18px;
    margin-top: 2px;
    accent-color: var(--base-font-color);
    cursor: pointer;
    flex-shrink: 0;
  }

  .item-content {
    flex: 1;
    min-width: 0;
  }

  .item-main {
    display: flex;
    flex-direction: column;
    margin-bottom: 6px;

    .item-number {
      font-weight: 600;
      color: var(--base-font-color);
      font-size: 0.9rem;
    }

    // ไฟล์นี้ไม่มีสไตล์ "จาง" ให้ reuse ตรงๆ — ใช้ fs-sm + opacity ตาม fallback rule (เหมือน pos-cart-line.vue)
    .item-new-code {
      font-size: var(--fs-sm);
      opacity: 0.6;
    }

    .item-desc {
      font-size: 0.8rem;
      color: #666;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .item-price-info {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
    font-size: 0.8rem;
    color: #888;

    .item-discount {
      color: var(--base-red);
      font-weight: 500;
    }
  }

  .item-total-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 4px;
    border-top: 1px solid #f0f0f0;

    .item-total-label {
      font-size: 0.8rem;
      color: #666;
    }

    .item-total-value {
      font-size: 0.9rem;
      font-weight: 700;
      color: var(--base-font-color);
    }
  }
}

// ==================== Summary ====================
.summary-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;

  .summary-label {
    font-size: 0.85rem;
    color: #666;
  }

  .summary-value {
    font-size: 0.9rem;
    font-weight: 600;
    color: #333;
  }

  &.bold {
    .summary-label {
      font-weight: 600;
      color: #333;
    }

    .summary-value {
      font-weight: 700;
    }
  }

  &.grand-total {
    padding: 10px 0 4px;

    .summary-label {
      font-size: 1rem;
      font-weight: 700;
      color: var(--base-font-color);
    }

    .summary-value {
      font-size: 1.1rem;
      font-weight: 700;
      color: var(--base-font-color);
    }
  }
}

.summary-input-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;

  .summary-label {
    font-size: 0.85rem;
    color: #666;
    flex-shrink: 0;
  }

  .summary-input {
    width: 120px;
    text-align: right;
    font-size: 0.9rem;
    padding: 4px 8px;
    border-radius: 6px;
    background-color: #f0faf7;
  }
}

.summary-divider {
  height: 1px;
  background: var(--color-border);
  margin: 8px 0;
}

// ==================== Payment Form ====================
.mobile-form-group {
  margin-bottom: 14px;

  .form-label {
    display: block;
    font-size: 0.85rem;
    font-weight: 500;
    color: #555;
    margin-bottom: 6px;
  }

  .form-control {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    font-size: 0.9rem;
    background: var(--color-card-bg);

    &:focus {
      border-color: var(--base-font-color);
      outline: none;
      box-shadow: 0 0 0 2px rgba(146, 19, 19, 0.1);
    }

    &:disabled {
      background: #f5f5f5;
      color: #999;
    }
  }

  select.form-control {
    appearance: auto;
  }

  .form-hint {
    display: block;
    font-size: 0.75rem;
    color: #999;
    margin-top: 4px;
  }
}

// ==================== Action Buttons ====================
.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 20px;

  .mobile-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;

    i {
      font-size: 1.1rem;
    }

    &:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
  }

  .mobile-btn-success {
    background: var(--base-green, #4caf50);
    color: white;
    border: none;
    padding: 12px 16px;
    border-radius: var(--radius-md);
    font-size: 0.95rem;
    font-weight: 600;
    cursor: pointer;

    &:active:not(:disabled) {
      opacity: 0.9;
    }
  }
}
</style>
