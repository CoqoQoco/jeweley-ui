<template>
  <div class="mt-2">
    <form @submit.prevent="onSave">
      <!-- Customer Information Section -->
      <div class="base-customer">
        <div class="filter-container mt-2">
          <div class="form-col-container">
            <!-- date and invoice number -->
            <div class="form-col-container">
              <div>
                <span class="title-text">{{ $t('view.sale.quotation.quotationDate') }}</span>
                <CalendarGeneric
                  class="w-100"
                  v-model="customer.quotationDate"
                  :showIcon="true"
                  :manualInput="true"
                  dateFormat="dd/mm/yy"
                />
              </div>

              <div>
                <span class="title-text">{{ $t('view.sale.quotation.quotationNumber') }}</span>
                <InputWithButton
                  v-model="customer.invoiceNumber"
                  type="text"
                  :readonly="true"
                  :btnTitle="$t('view.sale.quotation.generateNumber')"
                  @btn-click="generateQuotationNumber"
                >
                  <template #btn-content>
                    <i class="bi bi-arrow-clockwise"></i>
                  </template>
                </InputWithButton>
              </div>
            </div>

            <!-- convert price -->
            <div class="form-col-container d-flex justify-content-end align-items-end">
              <div class="">
                <span class="title-text">{{ $t('view.sale.quotation.currency') }}</span>
                <InputTextGeneric
                  v-model="customer.currencyUnit"
                  :trim="true"
                  class="input-bg input-narrow"
                />
              </div>
              <div class="">
                <span class="title-text">{{ $t('view.sale.quotation.rate') }}</span>
                <InputTextGeneric
                  v-model.number="customer.currencyMultiplier"
                  type="number"
                  :min="0"
                  :step="'any'"
                  class="input-bg input-narrow"
                />
              </div>
              <div v-if="canViewMargin" class="">
                <span class="title-text">{{ $t('view.sale.quotation.markup') }}</span>
                <InputTextGeneric
                  v-model.number="customer.markup"
                  type="number"
                  :min="0"
                  :step="'any'"
                  class="input-bg input-narrow"
                />
              </div>
              <div v-if="canViewMargin" class="">
                <span class="title-text">{{ $t('view.sale.quotation.discountPercent') }}</span>
                <InputWithButton
                  v-model.number="customer.discountPercent"
                  type="number"
                  width="100px"
                  min="0"
                  max="100"
                  step="any"
                  :btnTitle="$t('view.sale.quotation.setDiscount')"
                  @btn-click="applyGlobalDiscount"
                >
                   <template #btn-content>
                    <i class="bi bi-check-all"></i>
                  </template>
                </InputWithButton>
              </div>
            </div>
          </div>

          <!-- Break Down Section -->
          <SectionCardGeneric
            class="mt-3"
            :title="$t('view.sale.quotation.breakdownSection')"
            icon="bi-gem"
            headerStyle="filled"
          >
            <template #header-actions>
              <span
                :class="['breakdown-status-badge', breakdownComplete ? 'is-complete' : 'is-incomplete']"
                :title="breakdownComplete ? '' : $t('view.sale.quotation.breakdownIncompleteTooltip', { fields: breakdownMissingLabels })"
              >
                {{ breakdownComplete
                  ? $t('view.sale.quotation.breakdownComplete')
                  : $t('view.sale.quotation.breakdownIncomplete', { count: breakdownMissingCount }) }}
              </span>
            </template>

            <div class="form-col-container">
              <div>
                <span class="title-text">{{ $t('view.sale.quotation.goldPerOz') }}</span>
                <InputTextGeneric
                  :modelValue="goldPerOzDisplay"
                  :readonly="true"
                  class="input-bg input-narrow text-right"
                />
              </div>
              <div>
                <span class="title-text">{{ $t('view.sale.quotation.goldPerGms') }}</span>
                <InputWithButton
                  :modelValue="goldPerGramDisplay"
                  type="text"
                  width="120px"
                  :readonly="true"
                  btnClass="btn btn-main btn-sm"
                  :btnTitle="$t('view.sale.quotation.calcGold')"
                  @btn-click="isShow.goldCalculator = true"
                >
                  <template #btn-content>
                    <i class="bi bi-calculator"></i>
                  </template>
                </InputWithButton>
              </div>
              <div>
                <span class="title-text">{{ $t('view.sale.quotation.goldPerGmsThb') }}</span>
                <InputTextGeneric
                  :modelValue="goldPerGramThbDisplay"
                  :readonly="true"
                  class="input-bg input-narrow text-right"
                />
              </div>
              <div>
                <span class="title-text">{{ $t('view.sale.quotation.profitPercent') }}</span>
                <InputTextGeneric
                  v-model.number="customer.profitPercent"
                  type="number"
                  :min="0"
                  :max="100"
                  class="input-narrow"
                />
              </div>
              <div>
                <span class="title-text">{{ $t('view.sale.quotation.goldLossPercent') }}</span>
                <InputTextGeneric
                  v-model.number="customer.goldLossPercent"
                  type="number"
                  step="0.01"
                  :min="0"
                  class="input-narrow"
                />
              </div>
            </div>

            <div v-if="!breakdownComplete" class="breakdown-missing-hint">
              <i class="bi bi-exclamation-triangle"></i>
              <span>{{ $t('view.sale.quotation.breakdownIncompleteHint', { fields: breakdownMissingLabels }) }}</span>
            </div>
          </SectionCardGeneric>

          <!-- Customer Details Section -->
          <div class="customer-details-section mt-3">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="title-text-lg">{{ $t('view.sale.quotation.customerSection') }}</span>
              <div>
                <button
                  class="btn btn-sm btn-main mr-2"
                  type="button"
                  @click="onSearchCustomer"
                  :title="$t('view.sale.quotation.searchCustomer')"
                >
                  <i class="bi bi-search mr-1"></i>
                  <span>{{ $t('view.sale.quotation.searchCustomer') }}</span>
                </button>
                <button
                  class="btn btn-sm btn-green"
                  type="button"
                  @click="onCreateCustomer"
                  :title="$t('view.sale.quotation.addCustomer')"
                >
                  <i class="bi bi-person-plus mr-1"></i>
                  <span>{{ $t('view.sale.quotation.addCustomer') }}</span>
                </button>
                <button
                  v-if="customer.customerCode"
                  class="btn btn-sm btn-outline-main ml-2"
                  type="button"
                  @click="onEditCustomer"
                  :title="$t('view.sale.quotation.editCustomer')"
                >
                  <i class="bi bi-pencil mr-1"></i>
                  <span>{{ $t('common.btn.edit') }}</span>
                </button>
              </div>
            </div>

            <div class="customer-info-display">
              <div class="form-col-container">
                <div>
                  <span class="title-text">{{ $t('view.sale.quotation.customerName') }}</span>
                  <div class="customer-display-field">
                    {{ customer.name || '-' }}
                  </div>
                </div>
                <div>
                  <span class="title-text">{{ $t('view.sale.quotation.address') }}</span>
                  <div class="customer-display-field">
                    {{ customer.address || '-' }}
                  </div>
                </div>
                <div>
                  <span class="title-text">{{ $t('common.field.phone') }}</span>
                  <div class="customer-display-field">
                    {{ customer.tel || '-' }}
                  </div>
                </div>
                <div>
                  <span class="title-text">{{ $t('common.field.email') }}</span>
                  <div class="customer-display-field">
                    {{ customer.email || '-' }}
                  </div>
                </div>
              </div>
              <div class="form-col-container mt-2">
                <div>
                  <span class="title-text">{{ $t('common.field.remark') }}</span>
                  <InputTextGeneric
                    v-model="customer.remark"
                    :trim="true"
                    class="input-bg"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <slot name="productSearch" />

      <!-- Item Source Actions -->
      <div class="filter-container mt-2">
        <div class="d-flex align-items-center gap-2">
          <button class="btn btn-sm btn-main" type="button" @click="onOpenCostVersionPicker">
            <i class="bi bi-clock-history mr-1"></i>
            <span>{{ $t('view.sale.quotation.pullFromAppraisal') }}</span>
          </button>
        </div>
      </div>

      <!-- stock item -->
      <quotation-items-table
        :customer="customer"
        :sumNetWeight="Number(sumNetWeight)"
        :sumGoldWeight="Number(sumGoldWeight)"
        :sumDiamondWeight="Number(sumDiamondWeight)"
        :sumGemWeight="Number(sumGemWeight)"
        :sumAppraisalPrice="Number(sumAppraisalPrice)"
        :sumDiscountPrice="Number(sumDiscountPrice)"
        :sumConvertedPrice="Number(sumConvertedPrice)"
        :sumQty="Number(sumQty)"
        :sumTotalConvertedPrice="Number(sumTotalConvertedPrice)"
        :totalAfterDiscountAndAddition="Number(totalAfterDiscountAndAddition)"
        :totalBeforeVat="Number(totalBeforeVat)"
        :vatAmount="Number(vatAmount)"
        :grandTotalRaw="Number(grandTotalRaw)"
        :grandTotalRounded="Number(grandTotalRounded)"
        @del-item="delItem"
        @edit-stock="onEditStock($event.data, $event.index)"
        @copy-item="copyItem"
        @move-item="moveQuotationItem($event)"
        @move-item-to="moveQuotationItemTo($event)"
        @upload-copy-image="onUploadCopyImage"
        @blur-description="onBlueDescription($event.data, $event.index, $event.fieldName)"
        @blur-price="onBluePrice($event.data, $event.index, $event.fieldName)"
        @blur-qty="onBlueQty($event.data, $event.index, $event.fieldName)"
        @blur-freight="onBlueFreight"
        @update:freight="customer.freight = $event"
        @update:vat-percent="customer.vatPercent = $event"
        @update:special-discount="customer.specialDiscount = $event"
        @update:special-addition="customer.specialAddition = $event"
      />

      <div class="base-customer">
        <div class="filter-container mt-2">
          <div class="action-group-wrap">
            <!-- PDF Group -->
            <div class="action-btn-group">
              <button class="btn btn-sm btn-green" type="button" @click="printInvoice()">
                <i class="bi bi-file-earmark-pdf mr-1"></i>
                <span>{{ $t('view.sale.quotation.quotationBtn') }}</span>
              </button>
              <button class="btn btn-sm btn-outline-main" type="button" @click="previewInvoice()">
                <i class="bi bi-eye mr-1"></i>
                <span>{{ $t('view.sale.quotation.previewBtn') }}</span>
              </button>
              <button
                class="btn btn-sm btn-green"
                type="button"
                :disabled="!canViewMargin"
                :title="canViewMargin ? '' : $t('view.sale.quotation.noMarginAccessTooltip')"
                @click="printBreakdown()"
              >
                <i class="bi bi-file-earmark-pdf mr-1"></i>
                <span>{{ $t('view.sale.quotation.breakdownBtn') }}</span>
              </button>
              <button
                class="btn btn-sm btn-outline-main"
                type="button"
                :disabled="!canViewMargin"
                :title="canViewMargin ? '' : $t('view.sale.quotation.noMarginAccessTooltip')"
                @click="previewBreakdown()"
              >
                <i class="bi bi-eye mr-1"></i>
                <span>{{ $t('view.sale.quotation.previewBtn') }}</span>
              </button>
              <button
                class="btn btn-sm btn-green"
                type="button"
                :disabled="!canViewMargin || !customer.quotationItems || customer.quotationItems.length === 0"
                :title="canViewMargin ? '' : $t('view.sale.quotation.noMarginAccessTooltip')"
                @click="printBreakdownPrice()"
              >
                <i class="bi bi-file-earmark-pdf mr-1"></i>
                <span>{{ $t('view.sale.quotation.breakdownPriceBtn') }}</span>
              </button>
              <button
                class="btn btn-sm btn-outline-main"
                type="button"
                :disabled="!canViewMargin || !customer.quotationItems || customer.quotationItems.length === 0"
                :title="canViewMargin ? '' : $t('view.sale.quotation.noMarginAccessTooltip')"
                @click="previewBreakdownPrice()"
              >
                <i class="bi bi-eye mr-1"></i>
                <span>{{ $t('view.sale.quotation.previewBtn') }}</span>
              </button>
              <button
                class="btn btn-sm btn-green"
                type="button"
                :disabled="!customer.quotationItems || customer.quotationItems.length === 0"
                @click="printPhotoSheet()"
              >
                <i class="bi bi-images mr-1"></i>
                <span>{{ $t('view.sale.quotation.photoSheetBtn') }}</span>
              </button>
              <button
                class="btn btn-sm btn-green"
                type="button"
                :disabled="!customer.quotationItems || customer.quotationItems.length === 0 || isDownloadingImagesZip"
                @click="onDownloadImagesZip()"
              >
                <span v-if="isDownloadingImagesZip" class="spinner-border spinner-border-sm mr-2"></span>
                <i v-else class="bi bi-download mr-1"></i>
                <span>{{ $t('view.sale.quotation.downloadImagesZip') }}</span>
              </button>
              <button
                class="btn btn-sm btn-green"
                type="button"
                :disabled="!canViewMargin || !customer.quotationItems || customer.quotationItems.length === 0"
                :title="canViewMargin ? '' : $t('view.sale.quotation.noMarginAccessTooltip')"
                @click="printCostCheck()"
              >
                <i class="bi bi-file-earmark-pdf mr-1"></i>
                <span>{{ $t('view.sale.quotation.costCheckBtn') }}</span>
              </button>
              <button
                class="btn btn-sm btn-outline-main"
                type="button"
                :disabled="!canViewMargin || !customer.quotationItems || customer.quotationItems.length === 0"
                :title="canViewMargin ? '' : $t('view.sale.quotation.noMarginAccessTooltip')"
                @click="previewCostCheck()"
              >
                <i class="bi bi-eye mr-1"></i>
                <span>{{ $t('view.sale.quotation.previewBtn') }}</span>
              </button>
              <button class="btn btn-sm btn-green" type="button" @click="printSummary"
                :disabled="!customer.quotationItems || customer.quotationItems.length === 0">
                <i class="bi bi-file-earmark-pdf mr-1"></i>
                <span>{{ $t('view.sale.quotation.summaryBtn') }}</span>
              </button>
            </div>

            <!-- Export Group -->
            <div class="action-btn-group">
              <button class="btn btn-sm btn-green" type="button" @click="exportQuotationExcel"
                :disabled="!customer.quotationItems || customer.quotationItems.length === 0">
                <i class="bi bi-file-earmark-excel mr-1"></i>
                <span>{{ $t('view.sale.quotation.excelBtn') }}</span>
              </button>
              <button class="btn btn-sm btn-green" type="button" @click="exportBreakdownExcel"
                :disabled="!canViewMargin || !customer.quotationItems || customer.quotationItems.length === 0"
                :title="canViewMargin ? '' : $t('view.sale.quotation.noMarginAccessTooltip')">
                <i class="bi bi-file-earmark-excel mr-1"></i>
                <span>{{ $t('view.sale.quotation.breakdownExcelBtn') }}</span>
              </button>
              <button class="btn btn-sm btn-green" type="button" @click="exportBreakdownPriceExcel"
                :disabled="!canViewMargin || !customer.quotationItems || customer.quotationItems.length === 0"
                :title="canViewMargin ? '' : $t('view.sale.quotation.noMarginAccessTooltip')">
                <i class="bi bi-file-earmark-excel mr-1"></i>
                <span>{{ $t('view.sale.quotation.breakdownPriceExcelBtn') }}</span>
              </button>
              <button class="btn btn-sm btn-green" type="button" @click="exportSummaryExcel"
                :disabled="!customer.quotationItems || customer.quotationItems.length === 0">
                <i class="bi bi-file-earmark-excel mr-1"></i>
                <span>{{ $t('view.sale.quotation.summaryExcelBtn') }}</span>
              </button>
            </div>

            <!-- Action Group -->
            <div class="action-btn-group">
              <div class="cif-toggle mr-2" @click="pdfShowCifLabel = !pdfShowCifLabel">
                <input type="checkbox" v-model="pdfShowCifLabel" class="cif-checkbox" />
                <span class="cif-label">{{ $t('view.sale.quotation.cifLabel') }}</span>
              </div>
              <button class="btn btn-sm btn-main" type="submit">
                <span>{{ $t('view.sale.quotation.saveQuotation') }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>

    <!-- Hidden file input for one-time copy image -->
    <input
      ref="copyImageInput"
      type="file"
      accept="image/*"
      style="display: none"
      @change="onCopyImageChange"
    />

    <edit-stock-view
      :isShow="isShow.isEditStock"
      :modelStock="modelEditStock"
      :currencyUnit="customer.currencyUnit"
      :currencyRate="customer.currencyMultiplier"
      :mode="modelEditStock.stockNumber ? 'stock' : 'copy'"
      :markup="customer.markup"
      @closeModal="onCloseEditStockModal"
    />

    <ConfirmCreatePdfView
      :showModal="showItemsPerPageModal"
      :defaultItemsPerPage="itemsPerPageInput"
      :quotationNumber="customer.invoiceNumber"
      :defaultShowCifLabel="pdfShowCifLabel"
      :currencyUnit="customer.currencyUnit"
      @closeModal="showItemsPerPageModal = false"
      @confirm="onConfirmItemsPerPage"
      @saveAndCreate="onSaveAndCreatePdfAndSave"
    />

    <!-- Customer Modals -->
    <CustomerSearchModal
      :showModal="isShow.searchCustomer"
      @closeModal="onCloseCustomerModal"
      @customerSelected="onCustomerSelected"
    />

    <CustomerCreateModal
      :showModal="isShow.createCustomer"
      @closeModal="onCloseCustomerModal"
      @customerCreated="onCustomerCreated"
    />

    <CustomerEditModal
      :isShow="isShow.editCustomer"
      :customerData="editCustomerData"
      @closeModal="isShow.editCustomer = false"
      @customerUpdated="onCustomerUpdated"
    />

    <CostVersionPickerModal
      :showModal="isShow.costVersionPicker"
      @closeModal="isShow.costVersionPicker = false"
      @itemSelected="onCostVersionItemSelected"
    />

    <ExcelExportConfirmModal
      :isShowModal="showExcelModal"
      :documentNumber="customer.invoiceNumber || ''"
      :documentDate="customer.quotationDate"
      numberLabel="Quotation Number"
      dateLabel="Quotation Date"
      :title="$t('view.sale.quotation.confirmExcelTitle')"
      @close-modal="showExcelModal = false"
      @confirm-export="handleConfirmExcelExport"
    />

    <GoldCalculatorModal
      :isShow="isShow.goldCalculator"
      :defaultGoldPrice="customer.goldSpotPrice || 0"
      :defaultPremium="customer.goldPremium ?? 1.5"
      :defaultMarkup="customer.goldMarkup ?? 10"
      :defaultCurrencyRate="customer.currencyMultiplier || 0"
      @closeModal="isShow.goldCalculator = false"
      @select="onGoldCalculated"
    />

    <PhotoSheetDocNoModal
      v-model="showPhotoSheetModal"
      :defaultDocNo="customer.invoiceNumber"
      @confirm="onPhotoSheetConfirm"
    />
  </div>
</template>

<script>
import CalendarGeneric from '@/components/prime-vue/CalendarGeneric.vue'
import QuotationItemsTable from './quotation-items-table.vue'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import SectionCardGeneric from '@/components/generic/SectionCardGeneric.vue'
import InputWithButton from '@/components/input/input-with-button.vue'
import editStockView from '@/views/sale/quotation/modal/edit-stock-view.vue'

import ConfirmCreatePdfView from '@/views/sale/quotation/modal/confirm-create-pdf-view.vue'
import CustomerSearchModal from '@/views/sale/quotation/modal/customer-search-modal.vue'
import CustomerCreateModal from '@/views/sale/quotation/modal/customer-create-modal.vue'
import CostVersionPickerModal from '@/views/sale/quotation/modal/cost-version-picker-modal.vue'
import CustomerEditModal from '@/views/sale/quotation/modal/customer-edit-modal.vue'
import { generateInvoicePdf } from '@/services/helper/pdf/quotation/quotation-pdf-integration.js'
import { generateBreakdownPdf } from '@/services/helper/pdf/quotation/breakdown-pdf-integration.js'
import { generateBreakdownPricePdf } from '@/services/helper/pdf/quotation/breakdown-price-pdf-integration.js'
import { generateCostCheckPdf } from '@/services/helper/pdf/quotation/cost-check-pdf-integration.js'
import { generatePhotoSheetPdf } from '@/services/helper/pdf/photo-sheet/photo-sheet-pdf-integration.js'
import PhotoSheetDocNoModal from '@/components/modal/photo-sheet-doc-no-modal.vue'
import { downloadItemImagesZip, summarizeFailedCodes } from '@/services/helper/file/download-item-images.js'
import { useMasterApiStore } from '@/stores/modules/api/master-store.js'
import { usrStockProductApiStore } from '@/stores/modules/api/stock/product-api.js'
import { usrQuotationApiStore } from '@/stores/modules/api/sale/quotation-store.js'
import { InvoiceExcelBuilder } from '@/services/helper/excel/invoice/invoice-excel-builder.js'
import { BreakdownExcelBuilder } from '@/services/helper/excel/quotation/breakdown-excel-builder.js'
import { BreakdownPriceExcelBuilder } from '@/services/helper/excel/quotation/breakdown-price-excel-builder.js'
import { SaleSummaryPdfBuilder } from '@/services/helper/pdf/sale-summary/sale-summary-pdf-builder.js'
import { SaleSummaryExcelBuilder } from '@/services/helper/excel/sale-summary/sale-summary-excel-builder.js'
import { buildProductTypeLabelMap } from '@/services/helper/sale-summary/sale-summary-data.js'
import { getBreakdownSetting } from '@/services/helper/breakdown-setting-store.js'

import { formatDate, formatDateTime, formatISOString } from '@/services/utils/dayjs'
import { formatDocCurrency } from '@/services/utils/decimal.js'
import { computeDocumentTotals, convertedUnitPrice } from '@/services/utils/money.js'
import { buildCopyItem } from '@/services/utils/copy-item.js'
import { compressCopyItemImage } from '@/services/helper/file/compress-image.js'
import { warning, success, error } from '@/services/alert/sweetAlerts.js'
import { storage } from '@/services/storage.js'
import { hasMarginAccess } from '@/services/permission/margin-access.js'
import { moveMovableItem } from '@/services/utils/item-reorder.js'
import { ensureLineKey } from '@/services/utils/line-key.js'
import dayjs from 'dayjs'

import ExcelExportConfirmModal from '@/components/modal/excel-export-confirm-modal.vue'
import GoldCalculatorModal from '@/components/modal/gold-calculator-modal.vue'
import { classifyMaterial, getDocMaterialMode } from '@/services/helper/sale-material-columns.js'

const interfaceForm = {
  discount: 0,
  freight: 0,
  quotationDate: new Date(),
  name: null,
  invoiceNumber: null,
  goldPerOz: 0,
  goldSpotPrice: 0,
  goldPremium: 1.5,
  goldMarkup: 10,
  quotationItems: [],
  currencyMultiplier: 33.0,
  currencyUnit: 'US$',
  markup: 3.5,
  discountPercent: 0,
  specialDiscount: 0,
  specialAddition: 0,
  vatPercent: 0,
  customerCode: null,
  profitPercent: 15,
  goldLossPercent: null
}
const interfaceShow = {
  isEditStock: false,
  searchCustomer: false,
  createCustomer: false,
  costVersionPicker: false,
  editCustomer: false,
  goldCalculator: false
}

export default {
  name: 'QuotationView',

  components: {
    PhotoSheetDocNoModal,
    CalendarGeneric,
    InputTextGeneric,
    SectionCardGeneric,
    QuotationItemsTable,
    editStockView,
    ConfirmCreatePdfView,
    CustomerSearchModal,
    CustomerCreateModal,
    CostVersionPickerModal,
    CustomerEditModal,
    ExcelExportConfirmModal,
    InputWithButton,
    GoldCalculatorModal
  },

  setup() {
    const productStore = usrStockProductApiStore()
    const masterStore = useMasterApiStore()
    const quotationStore = usrQuotationApiStore()
    return { productStore, masterStore, quotationStore }
  },

  props: {
    modelForm: {
      type: Object,
      default: () => ({}),
      required: true
    },
    modelQuotation: {
      type: Object,
      default: () => ({}),
      required: true
    }
  },

  computed: {
    materialMode() {
      return getDocMaterialMode(this.customer.quotationItems)
    },
    form() {
      return this.modelForm || {}
    },
    canViewMargin() {
      return hasMarginAccess()
    },
    goldPerGramDisplay() {
      const gram = Number(this.customer.goldPerOz) || 0
      return gram.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    },
    goldPerOzDisplay() {
      const spot = Number(this.customer.goldSpotPrice) || Number(this.customer.goldPerOz) || 0
      if (!spot) return '-'
      return spot.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    },
    goldPerGramThbDisplay() {
      const rate = Number(this.customer.currencyMultiplier) || 0
      if (!rate) return '-'
      const thb = (Number(this.customer.goldPerOz) || 0) * rate
      return thb.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    },
    sumGoldWeight() {
      let sum = 0
      this.customer.quotationItems.forEach((item) => {
        if (item.materials) {
          item.materials
            .filter((m) => this.materialKind(m) === 'metal')
            .forEach((m) => {
              sum += Number(m.weight) || 0
            })
        }
      })
      return sum.toFixed(2)
    },
    sumDiamondWeight() {
      let sum = 0
      this.customer.quotationItems.forEach((item) => {
        if (item.materials) {
          item.materials
            .filter((m) => this.materialKind(m) === 'second')
            .forEach((m) => {
              sum += Number(m.weight) || 0
            })
        }
      })
      return sum.toFixed(2)
    },
    sumGemWeight() {
      let sum = 0
      this.customer.quotationItems.forEach((item) => {
        if (item.materials) {
          item.materials
            .filter((m) => this.materialKind(m) === 'gem')
            .forEach((m) => {
              sum += Number(m.weight) || 0
            })
        }
      })
      return sum.toFixed(2)
    },
    sumQty() {
      let sum = 0
      this.customer.quotationItems.forEach((item) => {
        sum += Number(item.qty) || 0
      })
      return sum
    },
    sumConvertPrice() {
      let sum = 0
      this.customer.quotationItems.forEach((item) => {
        sum += (Number(item.discountPrice) || 0) * this.customer.currencyMultiplier
      })
      return sum.toFixed(2)
    },
    sumAppraisalPrice() {
      let sum = 0
      this.customer.quotationItems.forEach((item) => {
        sum += Number(item.appraisalPrice) || 0
      })
      return sum.toFixed(2)
    },
    sumDiscountPrice() {
      let sum = 0
      this.customer.quotationItems.forEach((item) => {
        sum += (Number(item.appraisalPrice) || 0) * (1 - (item.discountPercent || 0) / 100)
      })
      return sum.toFixed(2)
    },
    sumConvertedPrice() {
      let sum = 0
      this.customer.quotationItems.forEach((item) => {
        sum += convertedUnitPrice(item, this.customer.currencyMultiplier, this.customer.currencyUnit)
      })
      return sum.toFixed(2)
    },
    // ยอดรวม F.O.B. — ต้องคิดจากตัวกลาง computeDocumentTotals เพื่อให้เกณฑ์การปัดตรงกับใบ PDF (half-up)
    documentTotals() {
      return computeDocumentTotals({
        items: this.customer.quotationItems,
        currencyRate: this.customer.currencyMultiplier,
        currencyUnit: this.customer.currencyUnit,
        specialDiscount: this.customer.specialDiscount,
        specialAddition: this.customer.specialAddition,
        freight: this.customer.freight,
        vatPercent: this.customer.vatPercent
      })
    },
    sumTotalConvertedPrice() {
      const value = this.documentTotals.subTotal
      return Number(value).toFixed(2)
    },
    sumNetWeight() {
      let gold = 0
      let diamond = 0
      let gem = 0
      this.customer.quotationItems.forEach((item) => {
        if (item.materials) {
          item.materials.forEach((m) => {
            const kind = this.materialKind(m)
            if (kind === 'metal') gold += Number(m.weight) || 0
            if (kind === 'second') diamond += Number(m.weight) || 0
            if (kind === 'gem') gem += Number(m.weight) || 0
          })
        }
      })
      const net = (diamond + gem) / 5 + gold
      return net ? net.toFixed(2) : (0).toFixed(2)
    },
    totalAfterDiscountAndAddition() {
      const total = Number(this.documentTotals.subTotal) || 0
      return total - this.documentTotals.specialDiscount + this.documentTotals.specialAddition
    },
    totalBeforeVat() {
      return this.totalAfterDiscountAndAddition + this.documentTotals.freight
    },
    vatAmount() {
      return this.documentTotals.vatAmount
    },
    grandTotalRaw() {
      return this.documentTotals.grandTotalRaw
    },
    grandTotalRounded() {
      return this.documentTotals.grandTotalRounded
    },
    editCustomerData() {
      return {
        code: this.customer.customerCode,
        nameTh: this.customer.name,
        nameEn: this.customer.nameEn || '',
        address: this.customer.address,
        telephone1: this.customer.tel,
        email: this.customer.email
      }
    },
    masterGold() {
      return this.masterStore.gold
    },
    masterGem() {
      return this.masterStore.gem
    },
    masterDiamondGrade() {
      return this.masterStore.diamondGrade
    },
    breakdownFieldsMeta() {
      return [
        { key: 'goldSpotPrice', label: this.$t('view.sale.quotation.goldPerOz') },
        { key: 'goldPerOz', label: this.$t('view.sale.quotation.goldPerGms') },
        { key: 'currencyMultiplier', label: this.$t('view.sale.quotation.rate') },
        // 0 = ไม่คิดค่าบริการ / ไม่คิด gold loss — เป็นค่าที่ถูกต้อง ไม่ใช่ "ยังไม่ได้กรอก"
        { key: 'profitPercent', label: this.$t('view.sale.quotation.profitPercent'), allowZero: true },
        { key: 'goldLossPercent', label: this.$t('view.sale.quotation.goldLossPercent'), allowZero: true }
      ]
    },
    breakdownMissingFields() {
      return this.breakdownFieldsMeta.filter((field) => {
        const value = this.customer[field.key]
        if (value === null || value === undefined || value === '') return true
        return field.allowZero ? false : Number(value) === 0
      })
    },
    breakdownMissingCount() {
      return this.breakdownMissingFields.length
    },
    breakdownMissingLabels() {
      return this.breakdownMissingFields.map((field) => field.label).join(', ')
    },
    breakdownComplete() {
      return this.breakdownMissingCount === 0
    },
    hasUnsavedItems() {
      return JSON.stringify(this.customer.quotationItems || []) !== this.savedItemsSnapshot
    }
  },

  watch: {
    async modelForm() {
      await this.fetchGetData()
    },
    async modelQuotation() {
      await this.fetchGetQuotation()
    }
  },

  data() {
    return {
      showPhotoSheetModal: false,
      isDownloadingImagesZip: false,
      customer: {
        ...interfaceForm
      },
      groupOrderRunning: {
        product: 1,
        etc: 5
      },
      isShow: { ...interfaceShow, isEditStock: false },
      modelEditStock: {},
      editStockIndex: null,
      copyUploadTarget: null,
      showItemsPerPageModal: false,
      itemsPerPageInput: 10,
      pdfShowCifLabel: true,
      pendingInvoiceParams: null,
      showExcelModal: false,
      savedItemsSnapshot: JSON.stringify([])
    }
  },

  methods: {
    materialKind(m) {
      return classifyMaterial(m, this.materialMode)
    },
    async generateQuotationNumber() {
      const res = await this.quotationStore.fetchGenerateNumber()
      if (res) {
        this.customer.invoiceNumber = res
      }
    },
    delItem(index) {
      this.customer.quotationItems.splice(index, 1)
    },

    calTotalPrice(items) {
      // ใช้ currencyMultiplier ในการคำนวณราคารวม
      const sum = items.reduce((total, item) => {
        return (
          total +
          (Number(item.price) / (this.customer.currencyMultiplier || 1)) * (Number(item.qty) || 1)
        )
      }, 0)
      return sum.toFixed(2)
    },
    calTotalPriceAfterDiscount(items) {
      // ใช้ currencyMultiplier และ per-item discountPercent ในการคำนวณราคารวมหลังหักส่วนลด
      const sum = items.reduce((total, item) => {
        const priceAfterDiscount =
          (((Number(item.appraisalPrice) || 0) * (1 - (item.discountPercent || 0) / 100)) /
            (this.customer.currencyMultiplier || 1)) *
          (Number(item.qty) || 1)
        return total + priceAfterDiscount
      }, 0)

      // + finsurance
      const freight = Number(this.customer.freight) || 0
      return (sum + freight).toFixed(2)
    },

    getGroupName(id) {
      switch (id) {
        case 'product':
          return this.$t('view.sale.quotation.itemsLabel')

        default:
          return 'Unknown'
      }
    },
    getDescription(stock) {
      return `${stock.productNameEn} ${stock.size ?? ''}`
    },
    GetMaterial(materials, fieldName, type) {
      let result = ''
      if (materials) {
        materials = materials.filter((item) => {
          return item.type === type
        })

        materials.forEach((item) => {
          result += `${item[fieldName]} `
        })
      }
      return result
    },
    onBluePrice(item, index, fieldName) {
      // แปลงค่าเป็นทศนิยม 3 ตำแหน่งเมื่อออกจาก input
      let newCal = {
        ...item,
        [fieldName]: item[fieldName] ? Number(item[fieldName]).toFixed(2) : 0,
        totalPrice: Number(item.price).toFixed(2)
      }

      // ในVue 3, เราสามารถอัปเดตได้โดยตรง
      this.customer.quotationItems[index] = newCal

    },
    onBlueFreight(freight) {
      // แปลงค่าเป็นทศนิยม 3 ตำแหน่งเมื่อออกจาก input
      this.customer.freight = freight ? Number(freight).toFixed(2) : 0
    },
    onBlueQty(item, index, fieldName) {
      let newCal = {
        ...item,
        [fieldName]: item[fieldName] ? Number(item[fieldName]) : 0
      }
      this.customer.quotationItems[index] = newCal
    },
    onBlueDescription(item, index, fieldName) {
      let newCal = {
        ...item,
        [fieldName]: item[fieldName] ? item[fieldName] : ''
      }
      this.customer.quotationItems[index] = newCal
    },
    // ฟังก์ชันสำหรับจัดรูปแบบตัวเลขให้มีลูกน้ำและทศนิยม 2 ตำแหน่ง (floor เป็นจำนวนเต็มเมื่อเป็นสกุลเงินต่างประเทศ)
    formatPrice(price) {
      return formatDocCurrency(price, this.customer.currencyUnit, 'th-TH')
    },

    applyGlobalDiscount() {
      this.customer.quotationItems.forEach((item) => {
        item.discountPercent = this.customer.discountPercent || 0
      })
    },
    async fetchGetData() {
      var data = await this.productStore.fetchDataGet({ formValue: this.form })

      if (data) {
        data = {
          ...data,
          price: data.productPrice ? Number(data.productPrice).toFixed(2) : 0,
          appraisalPrice: data.productPrice ? Number(data.productPrice).toFixed(2) : 0,
          description: data.productNameEn,
          group: 'product',
          planQty: data.planQty || 1,
          stockNumberOrigin: data.stockNumberOrigin || data.stockNumber,
          // รายการที่เพิ่มใหม่เริ่มที่ 0 เสมอ ส่วนลดหัวใบใส่ให้เฉพาะตอนกดปุ่ม "ตั้งส่วนลด" (applyGlobalDiscount)
          discountPercent: 0
        }

        this.customer.quotationItems.push(ensureLineKey(data))
      }
    },
    formatDateTime(date) {
      return date ? formatDateTime(date) : ''
    },
    formatDate(date) {
      return date ? formatDate(date) : ''
    },

    printInvoice() {
      // เปิด modal รับค่าจำนวนรายการต่อหน้า
      this.pendingInvoiceParams = {
        items: this.customer.quotationItems,
        customer: this.customer,
        invoiceDate: this.customer.quotationDate,
        filename: `Invoice_${dayjs().format('YYYYMMDD_HHmmss')}.pdf`
      }
      this.showItemsPerPageModal = true
    },
    onConfirmItemsPerPage(itemsPerPage, showCifLabel, showDecimals) {
      this.showItemsPerPageModal = false
      if (!this.pendingInvoiceParams) return
      generateInvoicePdf({
        ...this.pendingInvoiceParams,
        itemsPerPage: itemsPerPage,
        openInNewTab: false,
        customer: { ...this.pendingInvoiceParams.customer, showCifLabel: showCifLabel !== undefined ? showCifLabel : true, showDecimals }
      })
      this.pendingInvoiceParams = null
    },
    previewInvoice() {
      const win1 = window.open('', '_blank')
      generateInvoicePdf({
        items: this.customer.quotationItems,
        customer: { ...this.customer, showCifLabel: this.pdfShowCifLabel },
        invoiceDate: this.customer.quotationDate,
        filename: `Invoice_${dayjs().format('YYYYMMDD_HHmmss')}.pdf`,
        openInNewTab: true,
        targetWindow: win1
      })
    },

    printBreakdown() {
      if (!this.canViewMargin) return
      if (!this.validateBreakdownComplete()) return
      const filename = `Breakdown_${dayjs().format('YYYYMMDD_HHmmss')}.pdf`
      generateBreakdownPdf({
        items: this.customer.quotationItems,
        customer: this.customer,
        invoiceDate: this.customer.quotationDate,
        filename,
        openInNewTab: false,
        profitPercent: this.customer.profitPercent ?? 15,
        goldLossPercent: this.customer.goldLossPercent
      })
    },
    previewBreakdown() {
      if (!this.canViewMargin) return
      if (!this.validateBreakdownComplete()) return
      const win1 = window.open('', '_blank')
      generateBreakdownPdf({
        items: this.customer.quotationItems,
        customer: this.customer,
        invoiceDate: this.customer.quotationDate,
        filename: `Breakdown_${dayjs().format('YYYYMMDD_HHmmss')}.pdf`,
        openInNewTab: true,
        targetWindow: win1,
        profitPercent: this.customer.profitPercent ?? 15,
        goldLossPercent: this.customer.goldLossPercent
      })
    },

    printBreakdownPrice() {
      if (!this.canViewMargin) return
      if (!this.validateBreakdownComplete()) return
      generateBreakdownPricePdf({
        items: this.customer.quotationItems,
        customer: this.customer,
        invoiceDate: this.customer.quotationDate,
        filename: `BreakdownPrice_${dayjs().format('YYYYMMDD_HHmmss')}.pdf`,
        openInNewTab: false,
        profitPercent: this.customer.profitPercent ?? 15,
        goldLossPercent: this.customer.goldLossPercent
      })
    },
    previewBreakdownPrice() {
      if (!this.canViewMargin) return
      if (!this.validateBreakdownComplete()) return
      const win1 = window.open('', '_blank')
      generateBreakdownPricePdf({
        items: this.customer.quotationItems,
        customer: this.customer,
        invoiceDate: this.customer.quotationDate,
        filename: `BreakdownPrice_${dayjs().format('YYYYMMDD_HHmmss')}.pdf`,
        openInNewTab: true,
        targetWindow: win1,
        profitPercent: this.customer.profitPercent ?? 15,
        goldLossPercent: this.customer.goldLossPercent
      })
    },

    printPhotoSheet() {
      this.showPhotoSheetModal = true
    },

    async onPhotoSheetConfirm(docNo, { perPage } = {}) {
      await generatePhotoSheetPdf({ docNo, items: this.customer.quotationItems, perPage })
      success(this.$t('view.sale.quotation.success.photoSheet'))
    },

    async onDownloadImagesZip() {
      this.isDownloadingImagesZip = true
      try {
        const result = await downloadItemImagesZip({ docNo: this.customer.invoiceNumber, items: this.customer.quotationItems, nameBy: 'seq' })
        if (result.ok === 0) {
          warning(this.$t('view.sale.quotation.zipNoImages'))
          return
        }
        const message = this.$t('view.sale.quotation.zipSuccess', { ok: result.ok })
        if (result.failed === 0) {
          success(message)
          return
        }
        const { text, rest } = summarizeFailedCodes(result.failedCodes)
        let detail = this.$t('view.sale.quotation.zipFailedSuffix', { failed: result.failed, codes: text })
        if (rest > 0) detail += this.$t('view.sale.quotation.zipMoreCodes', { n: rest })
        warning(message + detail)
      } catch (e) {
        error(e?.message || String(e))
      } finally {
        this.isDownloadingImagesZip = false
      }
    },

    printCostCheck() {
      if (!this.canViewMargin) return
      const filename = `CostCheck_${dayjs().format('YYYYMMDD_HHmmss')}.pdf`
      generateCostCheckPdf({
        items: this.customer.quotationItems,
        customer: this.customer,
        invoiceDate: this.customer.quotationDate,
        filename,
        openInNewTab: false
      })
    },
    previewCostCheck() {
      if (!this.canViewMargin) return
      const win1 = window.open('', '_blank')
      generateCostCheckPdf({
        items: this.customer.quotationItems,
        customer: this.customer,
        invoiceDate: this.customer.quotationDate,
        filename: `CostCheck_${dayjs().format('YYYYMMDD_HHmmss')}.pdf`,
        openInNewTab: true,
        targetWindow: win1
      })
    },

    // ใบสรุปตามประเภทสินค้า — ชื่อประเภทต้องเป็นภาษาอังกฤษจาก master (productTypeName เป็นภาษาไทย)
    async loadProductTypeLabels() {
      try {
        await this.masterStore.fetchProductType()
      } catch {
        // ดึง master ไม่สำเร็จ — ออกเอกสารต่อได้โดยใช้ค่า fallback เดิม
        return {}
      }
      return buildProductTypeLabelMap(this.masterStore.productType)
    },

    // ตัวหารสกุลเงินของหน้านี้คือ currencyMultiplier
    buildSummaryOptions(productTypeLabels) {
      return {
        items: this.customer.quotationItems,
        customer: this.customer,
        documentDate: this.customer.quotationDate,
        documentTitle: this.$t('view.sale.quotation.summaryTitle'),
        documentNumber: this.customer.invoiceNumber,
        currencyUnit: this.customer.currencyUnit,
        divisor: this.customer.currencyMultiplier || 1,
        productTypeLabels
      }
    },
    async printSummary() {
      if (!this.customer.quotationItems || this.customer.quotationItems.length === 0) {
        warning(this.$t('view.sale.quotation.validation.noItems'), this.$t('common.label.incompleteData'))
        return
      }
      const productTypeLabels = await this.loadProductTypeLabels()
      const builder = new SaleSummaryPdfBuilder(this.buildSummaryOptions(productTypeLabels))
      await builder.downloadPDF()
    },
    onEditStock(item, index) {
      this.modelEditStock = JSON.parse(JSON.stringify(item))
      this.editStockIndex = index
      this.isShow.isEditStock = true
    },
    onCloseEditStockModal(payload) {
      this.isShow.isEditStock = false
      if (payload && payload.action === 'save' && payload.data) {
        // อัปเดตข้อมูลในตาราง - ใช้ deep copy เพื่อป้องกัน reference issues
        // payload.data ควรมี lineKey ติดมาอยู่แล้ว (มาจาก modelEditStock ที่ copy จาก item เดิม) — เผื่อกรณีหลุดหาย
        // ให้คงเลขเดิมของบรรทัดนี้ไว้ ไม่งั้น drag/ปุ่มขึ้นลงจะหาแถวนี้ไม่เจอ
        const existingLineKey = this.customer.quotationItems[this.editStockIndex]?.lineKey
        const updated = JSON.parse(JSON.stringify(payload.data))
        if (!updated.lineKey) updated.lineKey = existingLineKey
        this.customer.quotationItems[this.editStockIndex] = updated

        // sync discountPrice ถ้ามี priceDiscount (จาก modal)
        if (payload.data.priceDiscount !== undefined && payload.data.priceDiscount !== null) {
          this.customer.quotationItems[this.editStockIndex].discountPrice =
            payload.data.priceDiscount
        }
      }
      // รีเซ็ต editing state
      this.modelEditStock = {}
      this.editStockIndex = null
    },
    copyItem(item, index) {
      // หน้าใบเสนอราคายังคง reset ราคาประเมินกลับเป็นราคาตั้งต้นเหมือนเดิม (resetAppraisal)
      const newItem = buildCopyItem(item, { resetAppraisal: true })
      const sourceIndex = typeof index === 'number' && index >= 0
        ? index
        : this.customer.quotationItems.indexOf(item)
      const insertAt = sourceIndex >= 0 ? sourceIndex + 1 : this.customer.quotationItems.length
      this.customer.quotationItems.splice(insertAt, 0, newItem)
    },

    // ใช้ร่วมกันทั้งปุ่มขึ้น/ลง (moveQuotationItem) และลาก-วาง (moveQuotationItemTo) — ทุกบรรทัดย้ายได้หมด
    moveQuotationItem({ item, direction }) {
      const currentIndex = this.customer.quotationItems.findIndex((i) => i.lineKey === item.lineKey)
      if (currentIndex === -1) return

      const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1
      if (targetIndex < 0 || targetIndex >= this.customer.quotationItems.length) return

      const targetLineKey = this.customer.quotationItems[targetIndex].lineKey
      const position = direction === 'up' ? 'before' : 'after'
      const result = moveMovableItem(this.customer.quotationItems, item.lineKey, targetLineKey, position)

      if (result !== this.customer.quotationItems) {
        this.customer.quotationItems = result
      }
    },

    // ลาก-วาง: ย้ายบรรทัดไปวางก่อน/หลังบรรทัดเป้าหมายที่ปล่อย (ตารางเป็นคนคำนวณ fromLineKey/toLineKey/position ให้)
    moveQuotationItemTo({ fromLineKey, toLineKey, position }) {
      const result = moveMovableItem(this.customer.quotationItems, fromLineKey, toLineKey, position)

      if (result !== this.customer.quotationItems) {
        this.customer.quotationItems = result
      }
    },

    onUploadCopyImage(item) {
      this.copyUploadTarget = item
      this.$refs.copyImageInput.value = ''
      this.$refs.copyImageInput.click()
    },

    async onCopyImageChange(event) {
      const file = event.target.files[0]
      if (!file || !this.copyUploadTarget) return

      // บีบอัดก่อนเสมอ (สูงสุด 800px, ~150KB) — เก็บเป็น imageBase64 ตรงๆ ใน JSON ของใบเสนอราคา
      // ไม่บีบอัดจะทำให้ JSON เอกสารบวมมาก (พบจริงถึง 1.8MB ต่อใบ)
      const compressedFile = await compressCopyItemImage(file)

      const reader = new FileReader()
      reader.onload = (e) => {
        this.copyUploadTarget.imageBase64 = e.target.result
        this.copyUploadTarget = null
      }
      reader.readAsDataURL(compressedFile)
    },

    onOpenCostVersionPicker() {
      this.isShow.costVersionPicker = true
    },

    async onCostVersionItemSelected(version, groups) {
      this.isShow.costVersionPicker = false

      const allowedGroups = Array.isArray(groups) ? groups : ['Gold', 'Gem']

      // 1. Fetch stock product data (materials, imagePath, etc.)
      const data = await this.productStore.fetchDataGet({
        formValue: { stockNumber: version.stockNumber }
      })

      if (data) {
        // 2. Calculate appraisal price from cost version
        // ราคาตั้งขาย/ประเมินต้องรวมต้นทุนเต็ม (ไม่กรองตาม group ที่เลือกดึง) — การเลือกหัวข้อมีผลแค่รายการที่ถูกคัดลอกไปแสดงในใบเสนอราคาเท่านั้น
        const costTotal = (version.prictransection || []).reduce(
          (sum, t) => sum + (t.totalPrice || 0),
          0
        )
        const appraisalPrice = costTotal * (version.tagPriceMultiplier || 1)

        // 3. Map prictransection → priceTransactions format (กรองเฉพาะ group ที่เลือกดึงมาก่อน)
        const priceTransactions = (version.prictransection || [])
          .filter((t) => allowedGroups.includes(t.nameGroup || 'ETC'))
          .map((t) => ({
            nameGroup: t.nameGroup,
            nameDescription: t.nameDescription,
            qty: t.qty,
            qtyPrice: t.qtyPrice,
            qtyWeight: t.qtyWeight,
            qtyWeightPrice: t.qtyWeightPrice,
            totalPrice: t.totalPrice,
            applyGoldLoss: t.applyGoldLoss
          }))

        // 4. Add item to quotation
        const item = {
          ...data,
          price: data.productPrice ? Number(data.productPrice).toFixed(2) : 0,
          priceOrigin: data.productPrice ? Number(data.productPrice).toFixed(2) : 0,
          appraisalPrice: Number(appraisalPrice).toFixed(2),
          description: data.productNameEn,
          group: 'product',
          planQty: data.planQty || 1,
          qty: 1,
          stockNumberOrigin: data.stockNumberOrigin || data.stockNumber,
          materials: data.materials || [],
          priceTransactions: priceTransactions,
          source: 'costVersion',
          costVersionRunning: version.running,
          // เช่นเดียวกับ fetchGetData — ไม่ auto-apply ส่วนลดหัวใบให้รายการใหม่
          discountPercent: 0
        }

        this.customer.quotationItems.push(ensureLineKey(item))
      }
    },

    onSave() {
      this.fetchSaveQuotation()
    },
    async fetchSaveQuotation() {
      if (!this.customer.invoiceNumber) {
        await this.generateQuotationNumber()
      }

      const dataSave = this.customer.quotationItems
      const snapshot = JSON.stringify(dataSave || [])

      const formValue = {
        number: this.customer.invoiceNumber,

        customerCode: this.customer.customerCode,
        customerName: this.customer.name ? this.customer.name.trim() : '',
        customerAddress: this.customer.address ? this.customer.address.trim() : '',
        customerPhone: this.customer.tel ? this.customer.tel.trim() : '',
        customerEmail: this.customer.email ? this.customer.email.trim() : '',

        currency: this.customer.currencyUnit ? this.customer.currencyUnit.trim() : '',
        currencyRate: this.customer.currencyMultiplier || 1,

        markup: this.customer.markup || 0,
        discount: this.customer.discountPercent || 0,

        freight: this.customer.freight || 0,
        date: this.customer.quotationDate ? formatISOString(this.customer.quotationDate) : '',
        remark: this.customer.remark ? this.customer.remark.trim() : '',

        specialDiscount: this.customer.specialDiscount || 0,
        specialAddition: this.customer.specialAddition || 0,
        vat: this.customer.vatPercent || 0,
        goldPerOz: this.customer.goldPerOz || 0,
        goldSpotPrice: this.customer.goldSpotPrice || 0,
        goldPremium: this.customer.goldPremium || 0,
        goldMarkup: this.customer.goldMarkup || 0,
        profitPercent: this.customer.profitPercent ?? null,
        goldLossPercent: this.customer.goldLossPercent ?? null,
        subTotal: Number(this.sumTotalConvertedPrice) || 0,
        grandTotalRaw: this.grandTotalRaw,

        //data is quoatationItems in parse in json string
        data: JSON.stringify(dataSave || [])
      }

      const res = await this.quotationStore.fetchSave({ formValue })
      if (res) {
        this.savedItemsSnapshot = snapshot
      } else {
        // แสดงข้อความผิดพลาด
      }
    },
    async fetchGetQuotation() {
      const formValue = {
        number: this.modelQuotation.number || null
      }

      const res = await this.quotationStore.fetchGet({ formValue })

      if (res) {
        const needsGoldLossFallback =
          res.goldLossPercent === null || res.goldLossPercent === undefined || res.goldLossPercent === ''
        const breakdownSetting = needsGoldLossFallback ? await getBreakdownSetting() : null

        this.customer = {
          ...this.customer,
          ...res,
          // ใบเสนอราคาเก่าที่บันทึกไว้ก่อนมี lineKey (จำเป็นสำหรับ drag/ปุ่มขึ้น-ลง) — เติมย้อนหลังตอนโหลด
          quotationItems: res.data ? JSON.parse(res.data).map((item) => ensureLineKey(item)) : [],
          freight: res.freight || 0,

          currencyUnit: res.currency || 'THB',
          currencyMultiplier: res.currencyRate || 1,

          markup: res.markUp || 0,
          discountPercent: res.discount || 0,

          invoiceNumber: res.number || null,
          remark: res.remark || '',

          customerCode: res.customerCode,
          name: res.customerName || '',
          address: res.customerAddress || '',
          tel: res.customerPhone || '',
          email: res.customerEmail || '',

          specialDiscount: res.specialDiscount || 0,
          specialAddition: res.specialAddition || 0,
          vatPercent: res.vat || 0,
          goldPerOz: res.goldPerOz || 0,
          goldSpotPrice: res.goldSpotPrice || 0,
          goldPremium: res.goldPremium ?? 1.5,
          goldMarkup: res.goldMarkup ?? 10,
          profitPercent: res.profitPercent ?? 15,
          goldLossPercent: needsGoldLossFallback ? (breakdownSetting?.goldLossPercent ?? 12) : res.goldLossPercent
        }
        this.customer.quotationDate = res.date ? new Date(res.date) : new Date()
        this.savedItemsSnapshot = JSON.stringify(this.customer.quotationItems)
      }
    },
    onSaveAndCreatePdfAndSave(itemsPerPage, showCifLabel, showDecimals) {
      // Save the quotation first
      this.fetchSaveQuotation().then(() => {
        // After saving, generate and download the PDF
        generateInvoicePdf({
          items: this.customer.quotationItems,
          customer: { ...this.customer, showCifLabel: showCifLabel !== undefined ? showCifLabel : true, showDecimals },
          invoiceDate: this.customer.quotationDate,
          filename: `Invoice_${dayjs().format('YYYYMMDD_HHmmss')}.pdf`,
          openInNewTab: false,
          itemsPerPage: itemsPerPage
        })
      })
    },

    // Customer-related methods
    onSearchCustomer() {
      this.isShow.searchCustomer = true
    },

    onCreateCustomer() {
      this.isShow.createCustomer = true
    },

    onCustomerSelected(customerData) {
      this.customer = {
        ...this.customer,
        name: customerData.nameTh || customerData.nameEn || '',
        address: customerData.address || '',
        tel: customerData.telephone1 || '',
        email: customerData.email || '',
        customerId: customerData.id,
        customerCode: customerData.code
      }
      this.isShow.searchCustomer = false
    },

    onCustomerCreated(customerData) {
      this.customer = {
        ...this.customer,
        name: customerData.nameTh || customerData.nameEn || '',
        address: customerData.address || '',
        tel: customerData.telephone1 || '',
        email: customerData.email || '',
        customerId: customerData.id,
        customerCode: customerData.code
      }
      this.isShow.createCustomer = false
    },

    onEditCustomer() {
      this.isShow.editCustomer = true
    },

    onCustomerUpdated(data) {
      this.customer = {
        ...this.customer,
        name: data.nameTh || data.nameEn || '',
        address: data.address || '',
        tel: data.telephone1 || '',
        email: data.email || ''
      }
      this.isShow.editCustomer = false
    },

    onCloseCustomerModal() {
      this.isShow.searchCustomer = false
      this.isShow.createCustomer = false
    },

    onGoldCalculated(data) {
      // data = { code, name, goldPercent, pricePerGram, pricePerOz, goldSpotPrice, goldPremium, goldMarkup }
      this.customer.goldPerOz = data.pricePerGram
      this.customer.goldSpotPrice = data.goldSpotPrice
      this.customer.goldPremium = data.goldPremium
      this.customer.goldMarkup = data.goldMarkup
      this.isShow.goldCalculator = false
    },

    // Excel Export
    exportQuotationExcel() {
      if (!this.customer.quotationItems || this.customer.quotationItems.length === 0) {
        warning(this.$t('view.sale.quotation.validation.noItems'), this.$t('common.label.incompleteData'))
        return
      }
      this.showExcelModal = true
    },

    async handleConfirmExcelExport({ documentNumber, documentDate }) {
      const saleOrderData = {
        soNumber: documentNumber,
        specialDiscount: this.customer.specialDiscount || 0,
        specialAddition: this.customer.specialAddition || 0,
        freightAndInsurance: this.customer.freight || 0,
        vatPercent: this.customer.vatPercent || 0
      }
      const customerData = {
        name: this.customer.name || '',
        address: this.customer.address || '',
        tel: this.customer.tel || '',
        email: this.customer.email || '',
        phone: this.customer.tel || ''
      }
      const savedShowDecimals = storage.getItem('quotation-print-show-decimals-v2')
      const showDecimals = savedShowDecimals !== null
        ? savedShowDecimals === 'true'
        : true

      const builder = new InvoiceExcelBuilder(
        this.customer.quotationItems,
        customerData,
        dayjs(documentDate),
        saleOrderData,
        this.customer.currencyUnit || 'US$',
        this.customer.currencyMultiplier || 1,
        documentNumber,
        10,
        { documentTitle: 'QUOTATION', showDecimals }
      )
      await builder.downloadExcel()
      success(this.$t('view.sale.quotation.success.exportExcel'), `Quotation: ${documentNumber}`)
    },

    async exportBreakdownExcel() {
      if (!this.canViewMargin) return
      if (!this.customer.quotationItems || this.customer.quotationItems.length === 0) {
        warning(this.$t('view.sale.quotation.validation.noItems'), this.$t('common.label.incompleteData'))
        return
      }
      if (!this.validateBreakdownComplete()) return
      try {
        const breakdownSetting = await getBreakdownSetting()
        const builder = new BreakdownExcelBuilder({
          items: this.customer.quotationItems,
          customer: this.customer,
          invoiceDate: this.customer.quotationDate,
          invoiceNo: this.customer.invoiceNumber,
          currencyUnit: this.customer.currencyUnit,
          currencyMultiplier: this.customer.currencyMultiplier,
          profitPercent: this.customer.profitPercent ?? 15,
          goldLossPercent: this.customer.goldLossPercent ?? breakdownSetting.goldLossPercent
        })
        await builder.downloadExcel()
        success(this.$t('view.sale.quotation.success.exportBreakdownExcel'))
      } catch (err) {
        error(
          err.message || this.$t('view.sale.quotation.error.exportBreakdownExcel'),
          this.$t('view.sale.quotation.error.exportBreakdownExcelTitle')
        )
      }
    },

    async exportBreakdownPriceExcel() {
      if (!this.canViewMargin) return
      if (!this.customer.quotationItems || this.customer.quotationItems.length === 0) {
        warning(this.$t('view.sale.quotation.validation.noItems'), this.$t('common.label.incompleteData'))
        return
      }
      if (!this.validateBreakdownComplete()) return
      try {
        const breakdownSetting = await getBreakdownSetting()
        const builder = new BreakdownPriceExcelBuilder({
          items: this.customer.quotationItems,
          customer: this.customer,
          invoiceDate: this.customer.quotationDate,
          invoiceNo: this.customer.invoiceNumber,
          currencyUnit: this.customer.currencyUnit,
          currencyMultiplier: this.customer.currencyMultiplier,
          profitPercent: this.customer.profitPercent ?? 15,
          goldLossPercent: this.customer.goldLossPercent ?? breakdownSetting.goldLossPercent,
          laborAllSettingUsd: breakdownSetting.laborAllSettingUsd,
          laborWcpfrUsd: breakdownSetting.laborWcpfrUsd
        })
        await builder.downloadExcel()
        success(this.$t('view.sale.quotation.success.exportBreakdownPriceExcel'))
      } catch (err) {
        error(
          err.message || this.$t('view.sale.quotation.error.exportBreakdownPriceExcel'),
          this.$t('view.sale.quotation.error.exportBreakdownExcelTitle')
        )
      }
    },

    async exportSummaryExcel() {
      if (!this.customer.quotationItems || this.customer.quotationItems.length === 0) {
        warning(this.$t('view.sale.quotation.validation.noItems'), this.$t('common.label.incompleteData'))
        return
      }
      const productTypeLabels = await this.loadProductTypeLabels()
      const builder = new SaleSummaryExcelBuilder(this.buildSummaryOptions(productTypeLabels))
      await builder.downloadExcel()
      success(this.$t('view.sale.quotation.success.exportSummaryExcel'))
    },

    getRowClass(data, index) {
      // เพิ่มสีไฮไลท์สำหรับ row ที่กำลังแก้ไข
      if (this.editStockIndex === index) {
        return 'editing-row'
      }
      return ''
    },

    validateBreakdownComplete() {
      if (this.breakdownComplete) return true
      warning(
        this.$t('view.sale.quotation.breakdownIncompleteWarning', { fields: this.breakdownMissingLabels }),
        this.$t('common.label.incompleteData')
      )
      return false
    },

    onBeforeUnload(e) {
      if (!this.hasUnsavedItems) return
      e.preventDefault()
      e.returnValue = ''
    }
  },

  async created() {
    this.$nextTick(async () => {
      await this.masterStore.fetchGold()
      await this.masterStore.fetchGem()
      await this.masterStore.fetchDiamondGrade()
    })
  },

  async mounted() {
    if (this.customer.goldLossPercent === null || this.customer.goldLossPercent === undefined || this.customer.goldLossPercent === '') {
      const breakdownSetting = await getBreakdownSetting()
      if (this.customer.goldLossPercent === null || this.customer.goldLossPercent === undefined || this.customer.goldLossPercent === '') {
        this.customer.goldLossPercent = breakdownSetting.goldLossPercent
      }
    }
    window.addEventListener('beforeunload', this.onBeforeUnload)
  },

  beforeUnmount() {
    window.removeEventListener('beforeunload', this.onBeforeUnload)
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';
@import '@/assets/scss/overide-prime-vue/data-table-dub.scss';

.input-bg {
  background-color: #b5dad4 !important;
}

.remark-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 0.5rem;
}

.image-container {
  display: flex;
  justify-content: center;
  align-items: center;
}

.copy-img-wrap {
  width: 34px;
  height: 34px;
  border: 1.5px dashed #bbb;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  transition: border-color 0.2s, background 0.2s;

  &:hover {
    border-color: var(--base-font-color);
    background: #f0f0f0;
  }

  .copy-img-thumb {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .copy-img-placeholder {
    color: #bbb;
    font-size: 13px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &:hover .copy-img-placeholder {
    color: var(--base-font-color);
  }
}
.qty-container {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-right: 5px;
}

.type-container {
  font-size: var(--fs-sm);
  font-weight: bold;
  color: var(--base-font-color);
  padding: var(--sp-xs);
}

.material-cell {
  display: flex;
  gap: 1px;
  align-items: flex-start;
  min-width: 0;
}
.material-typecode {
  flex: 5;
  text-align: left;
  margin-right: 0.5rem;
  min-width: 120px;
  word-break: break-word;
  white-space: normal;
  overflow-wrap: anywhere;
  vertical-align: top;
}
.material-typecode-gold {
  flex: 5;
  text-align: center;
  margin-right: 0.5rem;
  min-width: 0;
  word-break: break-word;
  white-space: normal;
  overflow-wrap: anywhere;
  vertical-align: top;
}
.material-weight {
  flex: 1;
  vertical-align: top;
}

/* --- align cell content to top for all columns --- */
:deep(.p-column-body),
:deep(.p-cell-text),
.qty-container,
.type-container,
.form-control {
  align-items: flex-start !important;
  vertical-align: top !important;
}
:deep(.p-column-body) {
  vertical-align: top !important;
}
:deep(.p-column-body) > * {
  align-items: flex-start !important;
  justify-content: flex-start !important;
  display: flex;
}

/* Highlight row being edited */
:deep(.editing-row) {
  background-color: #fff3cd !important; /* Light yellow background */
  border-left: 4px solid #ffc107 !important; /* Yellow left border */
}

:deep(.editing-row:hover) {
  background-color: #fff3cd !important; /* Keep same color on hover */
}

:deep(.editing-row .p-column-body) {
  background-color: transparent !important;
}

/* Customer Section Styles */
.customer-details-section {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--sp-lg);
  background-color: var(--color-highlight-bg);
}

.customer-display-field {
  background-color: var(--color-card-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  padding: 0.375rem 0.75rem;
  min-height: 38px;
  display: flex;
  align-items: center;
  color: var(--base-font-color);
  font-weight: 500;
}

.customer-display-field:empty:before {
  content: '-';
  color: #6c757d;
  font-style: italic;
}

.title-text-lg {
  font-size: var(--fs-lg);
  font-weight: bold;
  color: var(--base-font-color);
}

.action-btn-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: #fafafa;
}

.action-group-wrap {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-md);
}

.input-narrow {
  width: 80px;
}

.breakdown-status-badge {
  display: inline-flex;
  align-items: center;
  padding: var(--sp-xs) var(--sp-md);
  border-radius: var(--radius-sm);
  font-size: var(--fs-sm);
  font-weight: 700;
  white-space: nowrap;

  &.is-complete {
    background: var(--overlay-white-chip);
    color: var(--on-inverse);
  }

  &.is-incomplete {
    background: var(--base-warning);
    color: var(--base-font-color);
  }
}

.breakdown-missing-hint {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-sm);
  margin-top: var(--sp-md);
  padding: var(--sp-sm) var(--sp-md);
  border-radius: var(--radius-sm);
  background: var(--base-warning);
  color: var(--base-font-color);
  font-size: var(--fs-sm);
  line-height: 1.5;

  i {
    flex-shrink: 0;
    margin-top: 2px;
  }
}

.cif-toggle {
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  white-space: nowrap;
}

.cif-checkbox {
  width: 14px;
  height: 14px;
  cursor: pointer;
}

.cif-label {
  font-size: var(--fs-sm);
  color: #555;
  cursor: pointer;
}
</style>
