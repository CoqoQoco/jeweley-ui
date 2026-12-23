<template>
  <div class="mobile-sale-detail-view">
    <!-- Loading State -->
    <div v-if="isLoading" class="mobile-container mobile-mt-2">
      <div class="mobile-loading">
        <div class="spinner"></div>
        <div class="loading-text">{{ $t('view.mobile.sale.loadingText') }}</div>
      </div>
    </div>

    <!-- SO Detail Content -->
    <div v-else-if="soData" class="mobile-container mobile-mt-1">
      <!-- SO Info Card -->
      <div class="info-card">
        <div class="card-header">
          <i class="bi bi-receipt"></i>
          <span>{{ $t('view.mobile.sale.soInfoTitle') }}</span>
          <span
            class="header-status-badge"
            :style="{ background: getStatusColor(soData.status) }"
          >
            {{ getStatusLabel(soData.status) }}
          </span>
        </div>
        <div class="card-body">
          <div class="info-row">
            <span class="info-label">{{ $t('view.mobile.sale.soNumberLabel') }}</span>
            <span class="info-value highlight">{{ soData.soNumber }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">{{ $t('view.mobile.sale.createDateLabel') }}</span>
            <span class="info-value">{{ formatDate(soData.createDate) }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">{{ $t('view.mobile.sale.createByLabel') }}</span>
            <span class="info-value">{{ soData.createBy || '-' }}</span>
          </div>
          <div v-if="soData.currencyUnit" class="info-row">
            <span class="info-label">{{ $t('view.mobile.sale.currencyLabel') }}</span>
            <span class="info-value">{{ soData.currencyUnit }} (Rate: {{ soData.currencyRate || 1 }})</span>
          </div>
        </div>
      </div>

      <!-- Customer Info Card -->
      <div v-if="hasCustomerInfo" class="info-card mobile-mt-2">
        <div class="card-header">
          <i class="bi bi-person"></i>
          <span>{{ $t('view.mobile.sale.customerInfoTitle') }}</span>
        </div>
        <div class="card-body">
          <div v-if="soData.customerName" class="info-row">
            <span class="info-label">{{ $t('view.mobile.sale.customerNameLabel') }}</span>
            <span class="info-value">{{ soData.customerName }}</span>
          </div>
          <div v-if="soData.customerTel" class="info-row">
            <span class="info-label">{{ $t('view.mobile.sale.customerTelLabel') }}</span>
            <span class="info-value">{{ soData.customerTel }}</span>
          </div>
          <div v-if="soData.customerAddress" class="info-row remark-row">
            <span class="info-label">{{ $t('view.mobile.sale.customerAddressLabel') }}</span>
            <span class="info-value">{{ soData.customerAddress }}</span>
          </div>
        </div>
      </div>

      <!-- ==================== EDIT MODE ==================== -->
      <template v-if="isEditing">
        <!-- Currency Edit -->
        <div class="section-card mobile-mt-2">
          <div class="section-header-bar">
            <h3 class="section-title">
              <i class="bi bi-currency-exchange"></i>
              {{ $t('view.mobile.sale.currencySection') }}
            </h3>
          </div>
          <div class="currency-edit-row">
            <div class="currency-edit-field">
              <label class="currency-edit-label">{{ $t('view.mobile.sale.currencyEditLabel') }}</label>
              <AutoCompleteGeneric
                :modelValue="editCurrencyUnit"
                :staticOptions="CURRENCY_UNITS"
                :useStaticList="true"
                optionLabel="code"
                placeholder="เช่น US$, EUR"
                :forceSelection="false"
                customClass="currency-ac"
                @update:modelValue="onCurrencyChange"
              >
                <template #option="{ option }">
                  <span>{{ option.label }}</span>
                </template>
              </AutoCompleteGeneric>
            </div>
            <div class="currency-edit-field">
              <label class="currency-edit-label">{{ $t('view.mobile.sale.currencyRateLabel') }}</label>
              <input
                v-model="editCurrencyRate"
                type="number"
                class="form-control currency-edit-input"
                placeholder="เช่น 33.5"
                min="0"
                step="0.01"
              />
            </div>
          </div>
        </div>

        <!-- Add Item Section -->
        <div class="section-card mobile-mt-2">
          <div class="section-header-bar">
            <h3 class="section-title">
              <i class="bi bi-plus-circle"></i>
              {{ $t('view.mobile.sale.addItem') }}
            </h3>
          </div>

          <AddItemMethodSelector
            :activeTab="addItemTab"
            @update:activeTab="addItemTab = $event"
          />

          <!-- Tab A: Appraisal Jobs -->
          <div v-if="addItemTab === 'appraisal'">
            <AppraisalJobList
              :selectedItems="editItems"
              @add-item="addEditItem"
            />
          </div>

          <!-- Tab B: Scan -->
          <div v-if="addItemTab === 'scan'" class="scan-section">
            <div class="search-field-selector">
              <label class="field-selector-label">{{ $t('view.mobile.sale.searchBy') }}</label>
              <div class="field-selector-options">
                <button
                  v-for="option in searchFieldOptions"
                  :key="option.value"
                  class="field-option-btn"
                  :class="{ active: searchField === option.value }"
                  @click="searchField = option.value"
                >
                  <i :class="option.icon"></i>
                  {{ option.label }}
                </button>
              </div>
            </div>

            <QrScanner @scan="handleScan" />

            <div class="scanner-divider"><span>{{ $t('view.mobile.sale.orDivider') }}</span></div>

            <div class="manual-input-section">
              <input
                v-model="scanInput"
                type="text"
                class="form-control"
                :placeholder="searchFieldPlaceholder"
                @keyup.enter="handleManualSearch"
              />
              <button class="mobile-btn mobile-btn-primary mobile-mt-2" @click="handleManualSearch">
                <i class="bi bi-search"></i>
                {{ $t('view.mobile.sale.searchProduct') }}
              </button>
            </div>
          </div>
        </div>

        <!-- Invoiced Items (read-only, locked) -->
        <div v-if="invoicedItems.length > 0" class="items-section mobile-mt-2">
          <div class="section-header">
            <h3 class="section-title locked-title">
              <i class="bi bi-lock"></i>
              {{ $t('view.mobile.sale.invoicedItemsTitle') }} ({{ invoicedItems.length }})
            </h3>
          </div>
          <div class="items-container">
            <SoItemCard
              v-for="(item, index) in invoicedItems"
              :key="'inv-' + item.stockNumber + '-' + index"
              :item="item"
            />
          </div>
        </div>

        <!-- Editable Items -->
        <ItemList
          :items="editItems"
          @update-item="updateEditItem"
          @remove-item="removeEditItem"
        />
      </template>

      <!-- ==================== VIEW MODE ==================== -->
      <template v-else>
        <!-- Items List (read-only) -->
        <div class="items-section mobile-mt-2">
          <div class="section-header">
            <h3 class="section-title">
              <i class="bi bi-box-seam"></i>
              {{ $t('view.mobile.sale.itemListTitle') }} ({{ soItems.length }})
            </h3>
          </div>
          <div class="items-container">
            <SoItemCard
              v-for="(item, index) in soItems"
              :key="item.stockNumber + '-' + index"
              :item="item"
            />
          </div>
        </div>
      </template>

      <!-- Summary -->
      <div class="summary-card mobile-mt-2">
        <div class="summary-row">
          <span class="summary-label">{{ $t('view.mobile.sale.summaryItemCount') }}</span>
          <span class="summary-value">{{ displayItemCount }} {{ $t('view.mobile.sale.summaryItemUnit') }}</span>
        </div>
        <div class="summary-divider"></div>
        <div class="summary-row">
          <span class="summary-label">{{ $t('view.mobile.sale.summaryFob') }}</span>
          <span class="summary-value">{{ formatCurrency(displayTotalAmount) }} {{ displayCurrency }}</span>
        </div>
        <div v-if="Number(soData.specialDiscount) > 0" class="summary-row">
          <span class="summary-label">{{ $t('view.mobile.sale.summarySpecialDiscount') }}</span>
          <span class="summary-value discount">-{{ formatCurrency(soData.specialDiscount) }}</span>
        </div>
        <div v-if="Number(soData.specialAddition) > 0" class="summary-row">
          <span class="summary-label">{{ $t('view.mobile.sale.summarySpecialAddition') }}</span>
          <span class="summary-value addition">+{{ formatCurrency(soData.specialAddition) }}</span>
        </div>
        <div v-if="Number(soData.freight) > 0" class="summary-row">
          <span class="summary-label">Freight & Insurance</span>
          <span class="summary-value">{{ formatCurrency(soData.freight) }}</span>
        </div>
        <div v-if="hasFinancialFields" class="summary-divider"></div>
        <div v-if="hasFinancialFields" class="summary-row">
          <span class="summary-label">{{ $t('view.mobile.sale.summaryBeforeVat') }}</span>
          <span class="summary-value">{{ formatCurrency(soTotalBeforeVat) }} {{ displayCurrency }}</span>
        </div>
        <div v-if="Number(soData.vat) > 0" class="summary-row">
          <span class="summary-label">VAT ({{ soData.vat }}%)</span>
          <span class="summary-value">{{ formatCurrency(soVatAmount) }}</span>
        </div>
        <div class="summary-divider"></div>
        <div class="summary-row total">
          <span class="summary-label">{{ hasFinancialFields ? $t('view.mobile.sale.summaryNetTotal') : $t('view.mobile.sale.summaryGrandTotal') }}</span>
          <span class="summary-value">{{ formatCurrency(soGrandTotal) }} {{ displayCurrency }}</span>
        </div>
        <div v-if="hasCurrencyConversion" class="summary-row reference">
          <span class="summary-label">{{ $t('view.mobile.sale.summaryEquivalent') }}</span>
          <span class="summary-value">{{ formatCurrency(currentTotalAmountTHB) }} {{ $t('view.mobile.sale.summaryBahtUnit') }}</span>
        </div>
      </div>

      <!-- Remark -->
      <div v-if="soData.remark" class="info-card mobile-mt-2">
        <div class="card-header">
          <i class="bi bi-chat-left-text"></i>
          <span>{{ $t('view.mobile.sale.remarkTitle') }}</span>
        </div>
        <div class="card-body">
          <div class="remark-text">{{ soData.remark }}</div>
        </div>
      </div>

      <!-- Invoice Info (if invoiced) -->
      <div v-if="soData.invoiceNumber" class="info-card mobile-mt-2">
        <div class="card-header invoice-header">
          <i class="bi bi-file-earmark-check"></i>
          <span>{{ $t('view.mobile.sale.invoiceInfoTitle') }}</span>
        </div>
        <div class="card-body">
          <div class="info-row">
            <span class="info-label">{{ $t('view.mobile.sale.invoiceNumberLabel') }}</span>
            <span class="info-value highlight">{{ soData.invoiceNumber }}</span>
          </div>
        </div>
      </div>

      <!-- ==================== INVOICE CREATION FORM ==================== -->
      <div v-if="showInvoiceForm" class="mobile-mt-2">
        <InvoiceCreationForm
          :soData="soData"
          :stockItems="stockItems"
          :reloadSo="reloadSaleOrderSilently"
          :soStale="isSoStale"
          @invoice-created="onInvoiceCreated"
          @cancel="onInvoiceCancel"
        />
      </div>

      <!-- ==================== ACTION BUTTONS ==================== -->
      <div v-else class="action-buttons mobile-mt-3">
        <template v-if="isEditing">
          <button
            class="mobile-btn mobile-btn-primary"
            @click="saveChanges"
            :disabled="editItems.length === 0 && invoicedItems.length === 0"
          >
            <i class="bi bi-check-circle"></i>
            {{ $t('view.mobile.sale.saveEditBtn') }}
          </button>
          <button class="mobile-btn mobile-btn-outline" @click="cancelEdit">
            <i class="bi bi-x-circle"></i>
            {{ $t('view.mobile.sale.cancelBtn') }}
          </button>
        </template>

        <template v-else>
          <!-- Edit SO -->
          <button
            v-if="!allItemsInvoiced"
            class="mobile-btn mobile-btn-outline"
            @click="startEdit"
          >
            <i class="bi bi-pencil-square"></i>
            {{ $t('view.mobile.sale.editItemsBtn') }}
          </button>

          <!-- Print PDF -->
          <button
            class="mobile-btn mobile-btn-outline"
            @click="handlePrintPDF"
            :disabled="exportingPDF"
          >
            <i class="bi" :class="exportingPDF ? 'bi-hourglass-split spin-icon' : 'bi-file-pdf'"></i>
            {{ exportingPDF ? $t('view.mobile.sale.pdfLoadingBtn') : $t('view.mobile.sale.printSoBtn') }}
          </button>
          <div
            class="d-flex align-items-center"
            style="gap: 6px; cursor: pointer; padding: 4px 0"
            @click="pdfShowCifLabel = !pdfShowCifLabel"
          >
            <input
              type="checkbox"
              v-model="pdfShowCifLabel"
              style="width: 15px; height: 15px; cursor: pointer"
            />
            <span style="font-size: 0.8rem; color: #555; cursor: pointer">{{ $t('view.mobile.sale.showCifLabel') }}</span>
          </div>

          <!-- Create Invoice -->
          <button
            class="mobile-btn mobile-btn-success"
            @click="showInvoiceForm = true"
            :disabled="allItemsInvoiced"
          >
            <i class="bi bi-file-earmark-check"></i>
            {{ allItemsInvoiced ? $t('view.mobile.sale.invoicedAllBtn')
               : hasUnconfirmedItems ? $t('view.mobile.sale.confirmAndInvoiceBtn')
               : $t('view.mobile.sale.invoiceBtn') }}
          </button>

          <!-- Delete SO -->
          <button
            class="mobile-btn mobile-btn-danger"
            @click="inactiveSaleOrder()"
          >
            <i class="bi bi-trash"></i>
            {{ $t('view.mobile.sale.deleteSoBtn') }}
          </button>
        </template>
      </div>
    </div>

    <!-- Error State -->
    <div v-else class="mobile-container mobile-mt-2">
      <div class="mobile-empty-state">
        <i class="bi bi-exclamation-circle"></i>
        <div class="empty-title">{{ $t('view.mobile.sale.emptyTitle') }}</div>
        <div class="empty-subtitle">{{ $t('view.mobile.sale.emptySubtitle') }}</div>
        <button class="mobile-btn mobile-btn-primary mobile-mt-2" @click="loadSaleOrder">
          <i class="bi bi-arrow-clockwise"></i>
          {{ $t('view.mobile.sale.retryBtn') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { usrSaleOrderApiStore } from '@/stores/modules/api/sale/sale-order-store.js'
import { usrStockProductApiStore } from '@/stores/modules/api/stock/product-api.js'
import { SaleOrderPdfBuilder } from '@/services/helper/pdf/sale-order/sale-order-pdf-builder.js'
import { success, error, warning, confirmSubmit } from '@/services/alert/sweetAlerts.js'
import AutoCompleteGeneric from '@/components/prime-vue/AutoCompleteGeneric.vue'
import { CURRENCY_UNITS } from '@/constants/currency-units.js'
import SoItemCard from './components/so-item-card.vue'
import AddItemMethodSelector from './components/add-item-method-selector.vue'
import AppraisalJobList from './components/appraisal-job-list.vue'
import ItemList from './components/item-list.vue'
import InvoiceCreationForm from './components/invoice-creation-form.vue'
import QrScanner from '@/views/mobile/scan/components/qr-scanner.vue'
import { computeDocumentTotals, lineAmount } from '@/services/utils/money.js'
import { createLineKey } from '@/services/utils/line-key.js'
import dayjs from 'dayjs'
import 'dayjs/locale/th'

dayjs.locale('th')

export default {
  name: 'MobileSaleDetailView',

  components: {
    SoItemCard,
    AddItemMethodSelector,
    AppraisalJobList,
    ItemList,
    InvoiceCreationForm,
    QrScanner,
    AutoCompleteGeneric
  },

  setup() {
    const saleOrderStore = usrSaleOrderApiStore()
    const productStore = usrStockProductApiStore()
    return { saleOrderStore, productStore }
  },

  data() {
    return {
      soData: null,
      isLoading: true,
      stockItems: [],
      copyItems: [],
      exportingPDF: false,
      pdfShowCifLabel: true,
      CURRENCY_UNITS,
      editCurrencyUnit: '',
      editCurrencyRate: null,
      // Invoice form
      showInvoiceForm: false,
      isSoStale: false,
      // Edit mode
      isEditing: false,
      editItems: [],
      addItemTab: 'scan',
      scanInput: '',
      searchField: 'stockNumber',
      searchFieldOptions: [
        { value: 'stockNumber', label: this.$t('view.mobile.sale.fieldNewCode'), icon: 'bi bi-upc-scan' },
        { value: 'stockNumberOrigin', label: this.$t('view.mobile.sale.fieldOldCode'), icon: 'bi bi-tag' }
      ]
    }
  },

  computed: {
    soNumber() {
      return this.$route.params.soNumber || '-'
    },

    soItems() {
      return [...this.stockItems, ...this.copyItems]
    },

    hasCustomerInfo() {
      if (!this.soData) return false
      return !!(this.soData.customerName || this.soData.customerTel || this.soData.customerAddress)
    },

    // items ที่ออก invoice แล้ว (ล็อค แก้ไขไม่ได้)
    invoicedItems() {
      return this.stockItems.filter((item) => item.isInvoice)
    },

    // ตรวจว่ามี items ที่ยังไม่ confirm (มี stockNumber แต่ยังไม่ isConfirm และยังไม่ isInvoice)
    hasUnconfirmedItems() {
      return this.stockItems.some(item => item.stockNumber && !item.isConfirm && !item.isInvoice)
    },

    confirmedStockItemsCount() {
      return this.stockItems.filter((item) => item.isConfirm && !item.isInvoice).length
    },

    // ตรวจว่าทุก item ออก invoice แล้วหรือยัง
    allItemsInvoiced() {
      if (this.soItems.length === 0) return false
      const stockWithNumber = this.stockItems.filter((item) => item.stockNumber)
      if (stockWithNumber.length === 0) return false
      return stockWithNumber.every((item) => item.isInvoice)
    },

    // items ทั้งหมดรวม edit + invoiced (สำหรับคำนวณ summary ตอน edit)
    allCurrentItems() {
      return this.isEditing ? [...this.invoicedItems, ...this.editItems] : this.soItems
    },

    displayItemCount() {
      return this.allCurrentItems.length
    },

    // ยอดอ้างอิงบาท (ไม่แปลงสกุล) — ปัดครึ่งขึ้นเป็นรายชิ้นด้วยตัวกลางเดียวกับยอดที่แปลงสกุลแล้ว
    currentTotalAmountTHB() {
      return this.allCurrentItems.reduce((sum, item) => {
        const shapedItem = {
          appraisalPrice: item.appraisalPrice || item.price,
          discountPercent: item.discountPercent,
          qty: Number(item.qty) || 1
        }
        return sum + lineAmount(shapedItem, 1, 'THB')
      }, 0)
    },

    displayCurrency() {
      return this.soData?.currencyUnit || 'THB'
    },

    hasCurrencyConversion() {
      const rate = Number(this.soData?.currencyRate)
      return !!(this.soData?.currencyUnit && rate && rate !== 1)
    },

    // ยอดรวม F.O.B. ของรายการทั้งหมด — ต้องคิดจากตัวกลาง computeDocumentTotals เพื่อให้เกณฑ์การปัดตรงกับใบ PDF (half-up)
    documentTotals() {
      return computeDocumentTotals({
        items: this.allCurrentItems,
        currencyRate: this.soData?.currencyRate,
        currencyUnit: this.soData?.currencyUnit,
        specialDiscount: this.soData?.specialDiscount,
        specialAddition: this.soData?.specialAddition,
        freight: this.soData?.freight,
        vatPercent: this.soData?.vat
      })
    },

    displayTotalAmount() {
      return this.documentTotals.subTotal
    },

    searchFieldPlaceholder() {
      return this.searchField === 'stockNumber'
        ? this.$t('view.mobile.sale.scanInputPlaceholderNew')
        : this.$t('view.mobile.sale.scanInputPlaceholderOld')
    },

    hasFinancialFields() {
      if (!this.soData) return false
      return Number(this.soData.specialDiscount) > 0
        || Number(this.soData.specialAddition) > 0
        || Number(this.soData.freight) > 0
        || Number(this.soData.vat) > 0
    },

    soTotalAfterSpecial() {
      return this.displayTotalAmount
        - this.documentTotals.specialDiscount
        + this.documentTotals.specialAddition
    },

    soTotalBeforeVat() {
      return this.soTotalAfterSpecial + this.documentTotals.freight
    },

    soVatAmount() {
      return this.documentTotals.vatAmount
    },

    // ปัดครึ่งขึ้นเป็นจำนวนเต็มเสมอ ให้ตรงกับยอดที่พิมพ์บนใบสั่งขาย/ใบแจ้งหนี้
    soGrandTotal() {
      return this.documentTotals.grandTotalRounded
    }
  },

  mounted() {
    this.loadSaleOrder().then(() => {
      if (this.$route.query.openInvoice === 'true') {
        this.showInvoiceForm = true
      }
    })
  },

  methods: {
    // ==================== Load ====================
    async loadSaleOrder() {
      this.isLoading = true
      try {
        this.soData = null
        this.stockItems = []
        this.copyItems = []

        const response = await this.saleOrderStore.fetchGet({
          formValue: { soNumber: this.soNumber }
        })

        if (response) {
          this.soData = response
          this.parseItems(response)
          this.isSoStale = false
        }
      } finally {
        this.isLoading = false
      }
    },

    onInvoiceCancel() {
      this.showInvoiceForm = false
      // ข้อมูลบนจอเก่า — โหลดใหม่ทั้งหน้า ถ้าล้มจะเหลือหน้า error พร้อมปุ่มลองอีกครั้ง
      if (this.isSoStale) {
        // axios-helper แสดง error แล้ว
        this.loadSaleOrder().catch(() => {})
      }
    },

    // ห้ามแตะ isLoading / ล้าง soData — ฟอร์มออกใบจะ unmount และค่าที่กรอกหาย
    async reloadSaleOrderSilently() {
      this.isSoStale = true
      try {
        const response = await this.saleOrderStore.fetchGet({
          formValue: { soNumber: this.soNumber }
        })
        if (!response) return false

        this.soData = response
        this.stockItems = []
        this.copyItems = []
        this.parseItems(response)
        this.isSoStale = false
        return true
      } catch (err) {
        // axios-helper แสดง error แล้ว — คง isSoStale ให้ฟอร์มล็อกและให้กดโหลดใหม่
        return false
      }
    },

    parseItems(response) {
      let parsedData = null
      if (response.data && typeof response.data === 'string') {
        try {
          parsedData = JSON.parse(response.data)
        } catch (e) {
          // parse fail → parsedData remains null, parseItems will return early
        }
      } else if (response.data && typeof response.data === 'object') {
        parsedData = response.data
      }

      if (!parsedData) return

      // Extract freight from parsed data JSON into soData for PDF builder
      if (parsedData.freight != null) {
        this.soData.freight = Number(parsedData.freight) || 0
      }

      if (parsedData.stockItems || parsedData.copyItems) {
        this.stockItems = parsedData.stockItems || []
        this.copyItems = parsedData.copyItems || []
      } else if (parsedData.allItems) {
        this.stockItems = parsedData.allItems.filter((item) => item.stockNumber != null)
        this.copyItems = parsedData.allItems.filter((item) => item.stockNumber == null)
      } else if (Array.isArray(parsedData)) {
        this.stockItems = parsedData.filter((item) => item.stockNumber != null)
        this.copyItems = parsedData.filter((item) => item.stockNumber == null)
      }

      this.applyStockConfirm(response.stockConfirm || [])
    },

    // จับคู่แบบใช้แล้วตัดออก: lineKey ก่อนทุกบรรทัด แล้วค่อย fallback เลขสินค้า
    // fallback: แถวไม่มี lineKey ก่อน แล้วแถวยืนยันแล้วที่ lineKey ไม่เป็นของบรรทัดใดใน SO
    // (เช่น ลบบรรทัดแล้วสแกนเลขเดิมกลับ) — ไม่แย่งแถวของบรรทัดอื่น
    applyStockConfirm(stockConfirm) {
      const pool = [...stockConfirm]
      const matches = new Map()
      const take = (item, predicate) => {
        if (matches.has(item)) return
        const index = pool.findIndex(predicate)
        if (index > -1) matches.set(item, pool.splice(index, 1)[0])
      }

      this.stockItems.forEach((item) => {
        if (item.lineKey) take(item, (c) => c.lineKey === item.lineKey)
      })
      this.stockItems.forEach((item) => {
        take(item, (c) => c.stockNumber === item.stockNumber && !c.lineKey)
      })
      const ownedKeys = new Set([...this.stockItems, ...this.copyItems].map((item) => item.lineKey))
      this.stockItems.forEach((item) => {
        take(
          item,
          (c) => c.stockNumber === item.stockNumber && c.isConfirm && !ownedKeys.has(c.lineKey)
        )
      })

      // id ของแถวยืนยันเก็บแยกจาก item.id ที่มาจาก JSON
      this.stockItems.forEach((item) => {
        const row = matches.get(item)
        item.saleOrderProductId = row?.isConfirm && row.id ? row.id : null
      })

      matches.forEach((confirmed, item) => {
        item.isConfirm = confirmed.isConfirm
        item.isInvoice = confirmed.isInvoice
        item.invoice = confirmed.invoice
        item.isRemainProduct = confirmed.isRemainProduct
        item.message = confirmed.message
      })
    },

    // ==================== Edit Mode ====================
    startEdit() {
      // copy non-invoiced items เป็น working copy
      const nonInvoiced = this.soItems.filter((item) => !item.isInvoice)
      this.editItems = nonInvoiced.map((item) => ({ ...item }))
      this.editCurrencyUnit = this.soData.currencyUnit || 'US$'
      this.editCurrencyRate = this.soData.currencyRate || 33.0
      this.isEditing = true
    },

    cancelEdit() {
      this.isEditing = false
      this.editItems = []
      this.editCurrencyUnit = ''
      this.editCurrencyRate = null
      this.scanInput = ''
    },

    addEditItem(item) {
      this.editItems.push(item)
    },

    updateEditItem(index, updatedItem) {
      this.editItems[index] = updatedItem
    },

    removeEditItem(index) {
      this.editItems.splice(index, 1)
    },

    onCurrencyChange(value) {
      if (typeof value === 'object' && value !== null) {
        this.editCurrencyUnit = value.code || ''
      } else {
        this.editCurrencyUnit = value || ''
      }
    },

    async handleScan(decodedText) {
      if (!decodedText) return
      this.scanInput = decodedText
      await this.searchAndAddProduct(decodedText)
    },

    async handleManualSearch() {
      if (!this.scanInput || !this.scanInput.trim()) {
        warning(this.$t('view.mobile.sale.warningEnterStockNumber'))
        return
      }
      await this.searchAndAddProduct(this.scanInput.trim())
    },

    async searchAndAddProduct(searchValue) {
      const response = await this.productStore.fetchDataGet({
        formValue: { [this.searchField]: searchValue }
      })

      if (!response) {
        error(this.$t('view.mobile.sale.errorProductNotFound'), this.$t('view.mobile.sale.errorCheckStockNumber'))
        return
      }

      // Check duplicate ทั้ง editItems + invoicedItems
      const allItems = [...this.invoicedItems, ...this.editItems]
      const exists = allItems.some((item) => item.stockNumber === response.stockNumber)
      if (exists) {
        warning(this.$t('view.mobile.sale.warnProductAlreadyAdded'))
        return
      }

      const costPrice = Number(response.productPrice) || 0
      const tagPriceMultiplier = Number(response.tagPriceMultiplier) || 1
      const tagPrice = costPrice * tagPriceMultiplier

      this.editItems.push({
        stockNumber: response.stockNumber,
        productNumber: response.productNumber || '',
        description: response.productNameTh || response.productNameEn || '',
        costPrice: costPrice,
        price: tagPrice,
        appraisalPrice: tagPrice,
        tagPriceMultiplier: tagPriceMultiplier,
        discountPercent: 0,
        qty: 1,
        materials: response.materials || [],
        imagePath: response.imagePath || '',
        source: 'scan'
      })

      this.scanInput = ''
      success(this.$t('view.mobile.sale.successAddProduct'), `${response.stockNumber}`)
    },

    async saveChanges() {
      // รวม invoicedItems + editItems กลับเป็น stockItems / copyItems
      const allItems = [...this.invoicedItems, ...this.editItems]

      // spread item ก่อนเสมอ (ไม่ใช่ list field ตายตัว) — เก็บ lineKey/sourceStockNumber/productNameEn/Th/
      // priceTransactions ฯลฯ ไว้ครบ ไม่ทิ้งข้อมูลของ copy item ที่สร้างจากหน้าเว็บ (P2-6)
      const newStockItems = allItems
        .filter((item) => item.stockNumber)
        .map((item) => ({
          ...item,
          lineKey: item.lineKey || createLineKey(),
          productNumber: item.productNumber || '',
          description: item.description || '',
          costPrice: Number(item.costPrice) || 0,
          price: Number(item.price) || 0,
          appraisalPrice: Number(item.appraisalPrice) || Number(item.price) || 0,
          tagPriceMultiplier: Number(item.tagPriceMultiplier) || 1,
          discountPercent: Number(item.discountPercent) || 0,
          qty: Number(item.qty) || 1,
          materials: item.materials || [],
          imagePath: item.imagePath || '',
          imageBlobPath: item.imageBlobPath || null
        }))

      const newCopyItems = allItems
        .filter((item) => !item.stockNumber)
        .map((item) => ({
          ...item,
          lineKey: item.lineKey || createLineKey(),
          stockNumber: null,
          productNumber: item.productNumber || '',
          description: item.description || '',
          costPrice: Number(item.costPrice) || 0,
          price: Number(item.price) || 0,
          appraisalPrice: Number(item.appraisalPrice) || Number(item.price) || 0,
          tagPriceMultiplier: Number(item.tagPriceMultiplier) || 1,
          discountPercent: Number(item.discountPercent) || 0,
          qty: Number(item.qty) || 1,
          materials: item.materials || []
        }))

      const existingFreight = Number(this.soData.freight) || 0

      const formValue = {
        soNumber: this.soData.soNumber,
        customerCode: this.soData.customerCode || null,
        customerName: this.soData.customerName || '',
        customerTel: this.soData.customerTel || '',
        customerEmail: this.soData.customerEmail || '',
        customerAddress: this.soData.customerAddress || '',
        remark: this.soData.remark || '',
        currencyUnit: this.editCurrencyUnit || this.soData.currencyUnit || 'US$',
        currencyRate: Number(this.editCurrencyRate) || this.soData.currencyRate || 33.0,
        priority: this.soData.priority || 'mobile',
        soDate: this.soData.soDate || null,
        deliveryDate: this.soData.deliveryDate || null,
        refQuotation: this.soData.refQuotation || null,
        markup: this.soData.markup || null,
        goldRate: this.soData.goldRate || null,
        specialDiscount: this.soData.specialDiscount || 0,
        specialAddition: this.soData.specialAddition || 0,
        vat: this.soData.vat || 0,
        freight: existingFreight,
        // ต้องรวม copyItems ด้วยเสมอ (P2-3) — this.documentTotals ยังอิง allCurrentItems (invoicedItems + editItems)
        // อยู่ ณ จุดนี้ (isEditing ยังไม่ถูกตั้งเป็น false)
        subTotal: Number(this.documentTotals.subTotal) || 0,
        data: JSON.stringify({
          stockItems: newStockItems,
          copyItems: newCopyItems,
          allItems: [...newStockItems, ...newCopyItems],
          freight: existingFreight,
          copyFreight: existingFreight
        })
      }

      const result = await this.saleOrderStore.fetchSave({ formValue })

      if (result) {
        this.isEditing = false
        this.editItems = []
        success(this.$t('view.mobile.sale.successSaveEdit'))
        await this.loadSaleOrder()
      }
    },

    // ==================== PDF ====================
    async handlePrintPDF() {
      if (!this.soData) {
        warning(this.$t('view.mobile.sale.warnNoSoData'))
        return
      }

      this.exportingPDF = true
      try {
        const pdfData = {
          ...this.soData,
          items: this.soItems,
          totalAmount: this.currentTotalAmountTHB
        }
        const pdfBuilder = new SaleOrderPdfBuilder(pdfData, {
          currencyUnit: this.soData.currencyUnit || 'THB',
          currencyRate: Number(this.soData.currencyRate) || 1,
          showCifLabel: this.pdfShowCifLabel
        })
        const pdf = await pdfBuilder.generatePDF()
        const filename = `SO_${this.soData.soNumber}_${dayjs().format('YYYYMMDDHHmmss')}.pdf`
        pdf.download(filename)
        success(this.$t('view.mobile.sale.successCreatePdf'))
      } catch (err) {
        error(err.message || this.$t('view.mobile.sale.errorCreatePdf'))
      } finally {
        this.exportingPDF = false
      }
    },

    // ==================== Inactive ====================
    inactiveSaleOrder() {
      if (this.invoicedItems.length > 0) {
        warning(
          this.$t('view.mobile.sale.warnCannotDeleteInvoiced'),
          this.$t('view.mobile.sale.warnCannotDeleteTitle')
        )
        return
      }

      const msg = this.confirmedStockItemsCount > 0
        ? `ใบสั่งขาย ${this.soData.soNumber} มีสินค้าที่ยืนยันแล้ว ${this.confirmedStockItemsCount} รายการ\nระบบจะยกเลิกการยืนยันสินค้าทั้งหมดและลบใบสั่งขายนี้ ต้องการดำเนินการหรือไม่?`
        : `ต้องการลบใบสั่งขายเลขที่ ${this.soData.soNumber} หรือไม่?`

      confirmSubmit(msg, this.$t('view.mobile.sale.confirmDeleteTitle'), async () => {
        await this.saleOrderStore.fetchInactive({ soNumber: this.soData.soNumber })
        success(this.$t('view.mobile.sale.successDeleteSo'))
        this.$router.back()
      })
    },

    // ==================== Invoice ====================
    onInvoiceCreated() {
      this.showInvoiceForm = false
      this.loadSaleOrder()
    },

    // ==================== Helpers ====================
    getStatusColor(status) {
      switch (status) {
        case 'Draft':
          return '#9e9e9e'
        case 'Confirmed':
          return '#2196f3'
        case 'Invoiced':
          return '#4caf50'
        default:
          return '#9e9e9e'
      }
    },

    getStatusLabel(status) {
      switch (status) {
        case 'Draft':
          return this.$t('view.mobile.sale.statusDraft')
        case 'Confirmed':
          return this.$t('view.mobile.sale.statusConfirmed')
        case 'Invoiced':
          return this.$t('view.mobile.sale.statusInvoiced')
        default:
          return status || this.$t('view.mobile.sale.statusDraft')
      }
    },

    formatDate(dateString) {
      if (!dateString) return '-'
      return dayjs(dateString).format('DD/MM/YYYY HH:mm')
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

input {
  margin-top: 0px !important;
}

.mobile-sale-detail-view {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: calc(40px + env(safe-area-inset-bottom, 0px));
}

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

  .header-status-badge {
    margin-left: auto;
    padding: 3px 10px;
    border-radius: var(--radius-lg);
    font-size: 0.75rem;
    color: white;
    font-weight: 500;
  }

  &.invoice-header {
    background: #e8f5e9;
    color: #2e7d32;
    border-bottom-color: #c8e6c9;
  }
}

.card-body {
  padding: var(--sp-lg);
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 10px;
  gap: 12px;

  &:last-child {
    margin-bottom: 0;
  }

  &.remark-row {
    flex-direction: column;
    gap: 4px;
  }
}

.info-label {
  font-size: 0.85rem;
  color: #666;
  font-weight: 500;
  flex-shrink: 0;
  min-width: 100px;
}

.info-value {
  font-size: 0.9rem;
  color: #333;
  text-align: right;
  word-break: break-word;

  &.highlight {
    color: var(--base-font-color);
    font-weight: 600;
    font-size: 1rem;
  }
}

.remark-text {
  font-size: 0.9rem;
  color: #333;
  line-height: 1.5;
}

// ==================== Items Section ====================
.items-section {
  .section-header {
    margin-bottom: 10px;
  }

  .section-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 1rem;
    font-weight: 600;
    color: #333;
    margin: 0;

    i {
      color: var(--base-font-color);
    }

    &.locked-title {
      color: #999;

      i {
        color: #999;
      }
    }
  }

  .items-container {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
}

// ==================== Edit Mode - Add Item ====================
.section-card {
  background: var(--color-card-bg);
  border-radius: var(--radius-lg);
  padding: var(--sp-lg);
  box-shadow: var(--shadow-sm);
}

.section-header-bar {
  margin-bottom: 12px;

  .section-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 1rem;
    font-weight: 600;
    color: #333;
    margin: 0;

    i {
      color: var(--base-font-color);
    }
  }
}

.scan-section {
  .search-field-selector {
    margin-bottom: 12px;

    .field-selector-label {
      display: block;
      font-size: 0.8rem;
      font-weight: 500;
      color: #888;
      margin-bottom: 6px;
    }

    .field-selector-options {
      display: flex;
      gap: 8px;
    }

    .field-option-btn {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 10px 12px;
      border-radius: var(--radius-md);
      border: 1.5px solid var(--color-border);
      background: var(--color-card-bg);
      color: #666;
      font-size: 0.85rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;

      &:active {
        transform: scale(0.98);
      }

      &.active {
        border-color: var(--base-font-color);
        background: rgba(146, 19, 19, 0.05);
        color: var(--base-font-color);
        font-weight: 600;
      }
    }
  }

  .scanner-divider {
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 20px 0;

    &::before,
    &::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--color-border);
    }

    span {
      padding: 0 16px;
      color: #999;
      font-size: 0.9rem;
    }
  }

  .manual-input-section {
    max-width: 300px;
    margin: 0 auto;

    input {
      text-align: center;
    }
  }
}

// ==================== Summary ====================
.summary-card {
  background: var(--color-card-bg);
  border-radius: var(--radius-md);
  padding: var(--sp-lg);
  border: 1px solid var(--color-border);

  .summary-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 0;

    .summary-label {
      font-size: 0.9rem;
      color: #666;
    }

    .summary-value {
      font-size: 0.9rem;
      font-weight: 600;
      color: #333;

      &.discount {
        color: var(--base-red);
      }

      &.addition {
        color: #4caf50;
      }
    }

    &.total {
      .summary-label {
        font-size: 1rem;
        font-weight: 600;
        color: #333;
      }

      .summary-value {
        font-size: 1.15rem;
        font-weight: 700;
        color: var(--base-font-color);
      }
    }

    &.reference {
      .summary-label,
      .summary-value {
        font-size: 0.8rem;
        font-weight: 400;
        color: #999;
      }
    }
  }

  .summary-divider {
    height: 1px;
    background: #f0f0f0;
    margin: 6px 0;
  }
}

// ==================== Currency Edit ====================
.currency-edit-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.currency-edit-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.currency-edit-label {
  font-size: 0.8rem;
  font-weight: 500;
  color: #888;
  
}

.currency-edit-input {
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: 0.9rem;
  outline: none;
  transition: border-color 0.2s ease;
  height: 35px;

  &:focus {
    border-color: var(--base-font-color);
  }

  &::placeholder {
    color: #bbb;
  }
}

:deep(.currency-ac) {
  width: 100%;

  .p-autocomplete-input {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    font-size: 0.9rem;
    outline: none;
    transition: border-color 0.2s ease;

    &:focus {
      border-color: var(--base-font-color);
    }

    &::placeholder {
      color: #bbb;
    }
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

  .mobile-btn-danger {
    background: var(--base-red, #ff4d4d);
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

.spin-icon {
  animation: spin 2s linear infinite;
}

.mobile-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  background: var(--color-card-bg);
  border-radius: var(--radius-lg);

  .spinner {
    width: 40px;
    height: 40px;
    border: 3px solid #f3f3f3;
    border-top: 3px solid var(--base-font-color);
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }

  .loading-text {
    margin-top: 16px;
    color: #666;
    font-size: 0.9rem;
  }
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.mobile-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  background: var(--color-card-bg);
  border-radius: var(--radius-lg);
  text-align: center;

  i {
    font-size: 4rem;
    color: var(--color-border);
    margin-bottom: var(--sp-lg);
  }

  .empty-title {
    font-size: 1.1rem;
    font-weight: 600;
    color: #666;
    margin-bottom: 4px;
  }

  .empty-subtitle {
    font-size: 0.85rem;
    color: #999;
  }
}
</style>
