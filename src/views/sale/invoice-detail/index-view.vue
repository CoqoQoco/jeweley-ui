<template>
  <div class="app-container">
    <!-- Header Section -->
    <PageHeaderGeneric :title="$t('view.sale.invoiceDetail.title')" @back="goBack">
      <template #actions>
        <span v-if="currentViewingVersion" class="badge badge-warning">
          <i class="bi bi-eye mr-1"></i>
          {{ $t('view.sale.invoiceDetail.viewingVersion') }}: {{ currentViewingVersion }}
        </span>
        <ButtonGeneric
          v-if="currentViewingVersion"
          variant="outline"
          icon="bi-arrow-left"
          :label="$t('view.sale.invoiceDetail.restoreOriginal')"
          @click="restoreOriginalView"
        />
        <ButtonGeneric
          v-if="!isMaterial"
          variant="outline"
          icon="bi-plus-circle"
          :label="$t('view.sale.invoiceDetail.addVersion')"
          @click="openVersionModal"
        />
        <ButtonGeneric
          variant="outline"
          icon="bi-journal-text"
          :label="$t('view.sale.saleFlowManual.button')"
          @click="isShowManual = true"
        />
        <ButtonGeneric
          class="is-primary"
          icon="bi-printer"
          :label="$t('view.sale.invoiceDetail.printInvoice')"
          @click="reprintPDF"
        />
        <ActionMenuGeneric
          v-if="!isMaterial"
          :label="$t('view.sale.invoiceDetail.menuOtherDocs')"
          icon="bi-file-earmark-text"
          :items="otherDocMenuItems"
        />
        <ActionMenuGeneric
          v-if="!isMaterial"
          :label="$t('view.sale.invoiceDetail.menuExcel')"
          icon="bi-file-earmark-excel"
          :items="excelMenuItems"
        />
        <ActionMenuGeneric
          icon="bi-three-dots"
          :title="$t('view.sale.invoiceDetail.menuMore')"
          :items="moreMenuItems"
        />
      </template>
    </PageHeaderGeneric>

    <SaleFlowManualView
      :isShow="isShowManual"
      initialSection="tax"
      @closeModal="isShowManual = false"
    />

    <!-- Error State -->
    <div v-if="loadError" class="alert alert-danger">
      <i class="bi bi-exclamation-triangle mr-2"></i>
      {{ loadError }}
    </div>

    <!-- Invoice Detail Content -->
    <div v-else-if="invoiceData && invoiceData.invoiceNumber">
      <!-- Invoice and Customer Information -->
      <invoice-info-card
        :invoiceData="invoiceData"
        :isMaterial="isMaterial"
        class="mb-3"
        @edit-sale-team="showSaleTeamModal = true"
      />

      <!-- Invoice Items -->
      <invoice-items-table
        v-if="!isMaterial"
        :invoiceItems="invoiceItems"
        :invoiceData="invoiceData"
        :formSaleOrder="formSaleOrder"
        class="mb-3"
      />
      <material-invoice-items-table
        v-else
        :items="invoiceItems"
        class="mb-3"
      />


      <!-- Payment and Financial Summary with Version List -->
      <div class="form-content-payment-container" :class="{ 'form-content-payment-container--full': isMaterial }">
        <!-- Invoice Version List (3/12) — ไม่มีสำหรับ MATERIAL (ไม่มี concept version) -->
        <div v-if="!isMaterial" class="">
          <div class="card-container mb-3">
            <div class="card-header">
              <h6 class="mb-0"><i class="bi bi-clock-history mr-2"></i>{{ $t('view.sale.invoiceDetail.invoiceVersions') }}</h6>
            </div>
            <div class="card-body p-2">
              <div v-if="versionList.length === 0" class="text-center text-muted py-3">
                <i class="bi bi-inbox" style="font-size: 2rem"></i>
                <p class="mb-0 mt-2">{{ $t('view.sale.invoiceDetail.noVersion') }}</p>
              </div>
              <div v-else class="version-list">
                <div
                  v-for="version in versionList"
                  :key="version.versionNumber"
                  class="version-item"
                  @click="viewVersion(version)"
                >
                  <div class="d-flex justify-content-between align-items-start">
                    <div class="flex-grow-1">
                      <div class="version-number">
                        <i class="bi bi-file-earmark-pdf mr-1"></i>
                        {{ version.versionNumber }}
                      </div>
                      <div class="version-meta">
                        <small class="text-muted">
                          <i class="bi bi-calendar3 mr-1"></i>
                          {{ formatDate(version.createDate) }}
                        </small>
                      </div>
                      <div class="version-meta">
                        <small class="text-muted">
                          <i class="bi bi-person mr-1"></i>
                          {{ version.createBy }}
                        </small>
                      </div>
                    </div>
                    <div class="version-actions">
                      <button
                        class="btn btn-sm btn-outline-main"
                        @click.stop="printVersion(version)"
                        :title="$t('view.sale.invoiceDetail.printVersionTooltip')"
                      >
                        <i class="bi bi-eye"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <!-- Payment and Financial Summary (9/12) -->
        <div class="">
          <payment-section
            :invoiceData="invoiceData"
            :paidAmount="paidAmount"
            :grandTotalRounded="grandTotalRounded"
            class="mb-3"
            @record-payment="openPaymentForm"
            @delete-payment="confirmDeletePayment"
          />

          <money-summary-card
            :invoiceData="invoiceData"
            :subTotal="totalSelectedAmount"
            :totalAfterDiscountAndAddition="totalAfterDiscountAndAddition"
            :totalBeforeVat="totalBeforeVat"
            :vatAmount="vatAmount"
            :grandTotalRaw="grandTotalRaw"
            :grandTotalRounded="grandTotalRounded"
            :vatIncluded="!!invoiceData.vatIncluded"
            :specialDiscountEx="documentTotals.specialDiscount"
            :specialAdditionEx="documentTotals.specialAddition"
            :freightEx="documentTotals.freight"
            class="mb-3"
          />

          <!-- Remark -->
          <div v-if="invoiceData.remark" class="card-container mb-3">
            <div class="card-header">
              <h6 class="mb-0">{{ $t('view.sale.invoice.remark') }}</h6>
            </div>
            <div class="card-body">
              <p class="mb-0">{{ invoiceData.remark }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Invoice Version Modal -->
      <InvoiceVersionModal
        :isShowModal="showVersionModal"
        :invoiceData="invoiceData"
        :invoiceItems="invoiceItems"
        @close-modal="showVersionModal = false"
        @save="handleSaveVersion"
        @preview="handlePreviewVersion"
      />

      <!-- Invoice Confirm Print Modal -->
      <InvoiceConfirmPrintModal
        :isShowModal="showConfirmPrintModal"
        :invoiceData="invoiceData"
        :isPreviewOpen="isShowPreviewModal || isShowContinuousPreview"
        :sellerName="sellerName"
        :historyVersion="printHistoryVersion"
        :invoiceItems="invoiceItems"
        :invoiceTotalExSpecial="invoiceTotalExSpecial"
        :invoiceGrandTotal="documentTotals.grandTotalRounded"
        @close-modal="showConfirmPrintModal = false"
        @confirm-print="handleConfirmPrint"
        @preview-print="handlePreviewPrint"
      />

      <!-- Invoice PDF Preview Modal -->
      <InvoicePdfPreviewModal
        :isShowModal="isShowPreviewModal"
        :previewUrl="previewUrl"
        :previewSource="previewSource"
        :printAction="previewSource === 'guarantee' && lastGuaranteeCards?.mode === 'card'"
        @close-modal="closePreviewModal"
        @download="handlePreviewDownload"
      />

      <!-- Continuous Paper Print Preview Panel -->
      <ContinuousPrintPreviewPanel
        :isShowModal="isShowContinuousPreview"
        :model="continuousPreviewModel"
        :paperLabel="continuousPaperLabel"
        :offsetLabel="continuousOffsetLabel"
        :fileBaseName="lastPreviewPrintData?.invoiceNumber"
        @close-modal="closeContinuousPreview"
        @print-now="handleContinuousPrintNow"
      />

      <!-- Delivery Note Confirm Print Modal -->
      <DeliveryConfirmPrintModal
        :isShowModal="showDeliveryPrintModal"
        :invoiceData="invoiceData"
        @close-modal="showDeliveryPrintModal = false"
        @confirm-print="handleConfirmDeliveryPrint"
      />

      <!-- Guarantee Card Print Modal -->
      <GuaranteeCardPrintModal
        :isShowModal="showGuaranteeModal"
        :invoiceData="invoiceData"
        :invoiceItems="invoiceItems"
        :historyVersion="guaranteeHistoryVersion"
        @close-modal="showGuaranteeModal = false"
        @preview-print="handlePreviewGuarantee"
        @confirm-print="handleConfirmGuaranteePrint"
      />

      <!-- Certificate Print Modal -->
      <CertificatePrintModal
        :isShowModal="showCertificateModal"
        :invoiceData="invoiceData"
        :invoiceItems="invoiceItems"
        :historyVersion="certificateHistoryVersion"
        @close-modal="showCertificateModal = false"
        @preview-print="handlePreviewCertificate"
        @confirm-print="handleConfirmCertificatePrint"
      />

      <!-- Invoice Confirm Excel Modal -->
      <ExcelExportConfirmModal
        :isShowModal="showConfirmExcelModal"
        :documentNumber="invoiceData.invoiceNumber || ''"
        :documentDate="invoiceData.invoiceDate ? new Date(invoiceData.invoiceDate) : new Date()"
        numberLabel="Invoice Number"
        dateLabel="Invoice Date"
        @close-modal="showConfirmExcelModal = false"
        @confirm-export="handleConfirmExcelExport"
      />

      <!-- Payment Record Modal -->
      <PaymentRecordModal
        ref="paymentForm"
        :isShowModal="showPaymentModal"
        :invoiceData="invoiceData"
        :paidAmount="paidAmount"
        :grandTotalRounded="grandTotalRounded"
        :saving="savingPayment"
        :keepForm="savingPayment || paymentOutcomeUnknown"
        @close-modal="showPaymentModal = false"
        @save-payment="handleSavePayment"
      />

      <!-- Delete Invoice Reason Modal -->
      <DeleteInvoiceReasonModal
        :isShowModal="showDeleteReasonModal"
        @close-modal="showDeleteReasonModal = false"
        @confirm="onConfirmDeleteReason"
      />

      <!-- Sale Team (SALE/SUPPORT) Edit Modal -->
      <SaleTeamEditModal
        :isShow="showSaleTeamModal"
        :soNumber="invoiceData.soNumber"
        :salePerson="invoiceData.salePerson"
        :saleSupport="invoiceData.saleSupport"
        @close="showSaleTeamModal = false"
        @saved="handleSaleTeamSaved"
      />

      <PhotoSheetDocNoModal
        v-model="showPhotoSheetModal"
        :defaultDocNo="invoiceData.invoiceNumber"
        @confirm="onPhotoSheetConfirm"
      />
    </div>
  </div>
</template>

<script>
import InvoiceVersionModal from './modal/invoice-version-modal.vue'
import InvoiceConfirmPrintModal from './modal/invoice-confirm-print-modal.vue'
import InvoicePdfPreviewModal from './modal/invoice-pdf-preview-modal.vue'
import ContinuousPrintPreviewPanel from './modal/continuous-print-preview-panel.vue'
import DeliveryConfirmPrintModal from './modal/delivery-confirm-print-modal.vue'
import GuaranteeCardPrintModal from './modal/guarantee-card-print-modal.vue'
import CertificatePrintModal from './modal/certificate-print-modal.vue'
import ExcelExportConfirmModal from '@/components/modal/excel-export-confirm-modal.vue'
import PaymentRecordModal from './modal/payment-record-modal.vue'
import DeleteInvoiceReasonModal from './modal/delete-invoice-reason-modal.vue'
import SaleTeamEditModal from './modal/sale-team-edit-modal.vue'
import InvoiceInfoCard from './components/invoice-info-card.vue'
import InvoiceItemsTable from './components/invoice-items-table.vue'
import PaymentSection from './components/payment-section.vue'
import MoneySummaryCard from './components/money-summary-card.vue'
import PageHeaderGeneric from '@/components/generic/PageHeaderGeneric.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import ActionMenuGeneric from '@/components/generic/ActionMenuGeneric.vue'
import SaleFlowManualView from '../manual/sale-flow-manual-view.vue'
import { useInvoiceApiStore } from '@/stores/modules/api/sale/invoice-store.js'
import { usrSaleOrderApiStore } from '@/stores/modules/api/sale/sale-order-store.js'
import { useAuthStore } from '@/stores/modules/authen/authen-store.js'
import { useMasterApiStore } from '@/stores/modules/api/master-store.js'
import { error, success, warning } from '@/services/alert/sweetAlerts.js'
import { confirmThenSubmit } from '@/composables/useConfirmSubmit.js'
import { isTaxContinuousPaper, getTaxPaperConfig } from '@/services/helper/print/tax-paper.js'
import { isClientRejection, fetchVoidDocCounts, formatCertificateNos, buildVoidDocsHtml } from '@/services/helper/invoice/void-docs.js'
import { generatePhotoSheetPdf } from '@/services/helper/pdf/photo-sheet/photo-sheet-pdf-integration.js'
import PhotoSheetDocNoModal from '@/components/modal/photo-sheet-doc-no-modal.vue'
import { downloadItemImagesZip, summarizeFailedCodes } from '@/services/helper/file/download-item-images.js'
import { invoicePdfService } from '@/services/helper/pdf/invoice/invoice-pdf-integration.js'
import { invoiceSummaryPdfService } from '@/services/helper/pdf/invoice-summary/invoice-summary-integration.js'
import { invoiceExcelService } from '@/services/helper/excel/invoice/invoice-excel-integration.js'
import { deliveryPdfService } from '@/services/helper/pdf/delivery/delivery-pdf-integration.js'
import { guaranteeCardPdfService } from '@/services/helper/pdf/guarantee-card/guarantee-card-pdf-integration.js'
import { checkCardPrinterReady } from '@/services/helper/pdf/guarantee-card/guarantee-card-printer-check.js'
import { useLoadingStore } from '@/stores/modules/master/loading-store.js'
import { loadCompanyInfo } from '@/config/company-info.js'
import { printCardsInBatches } from '@/services/helper/pdf/guarantee-card/guarantee-card-batch-print.js'
import { certificatePdfService } from '@/services/helper/pdf/certificate/certificate-pdf-integration.js'
import { useCertificateApiStore } from '@/stores/modules/api/sale/certificate-store.js'
import { buildCertificateSnapshot, isWalkInCustomer } from '@/services/helper/pdf/certificate/certificate-data.js'
import { SaleSummaryPdfBuilder } from '@/services/helper/pdf/sale-summary/sale-summary-pdf-builder.js'
import { SaleSummaryExcelBuilder } from '@/services/helper/excel/sale-summary/sale-summary-excel-builder.js'
import { buildProductTypeLabelMap } from '@/services/helper/sale-summary/sale-summary-data.js'
import dayjs from 'dayjs'
import { computeInvoiceTotalExSpecial } from '@/services/helper/print/so-draft-bill.js'
import { formatDocCurrency } from '@/services/utils/decimal.js'
import usePaymentSubmit from '@/composables/usePaymentSubmit.js'
import { computeInvoiceTotals, computeInvoicePricing, convertedUnitPrice, lineAmount, vatIncludedUnitEx, vatIncludedRowEx } from '@/services/utils/money.js'
import { ensureLineKey } from '@/services/utils/line-key.js'
import { isMaterialInvoice } from '@/constants/invoice-types.js'
import { toMaterialInvoiceItems } from '@/services/helper/invoice/material-invoice-items.js'
import MaterialInvoiceItemsTable from './components/material-invoice-items-table.vue'
import { classifyMaterial, getDocMaterialMode } from '@/services/helper/sale-material-columns.js'

// ค่าราคา/VAT ที่พิมพ์จริงของใบ A4 สำหรับเก็บในประวัติการพิมพ์
function a4PriceLogFields(pdfData, a4PriceOptions) {
  if (!a4PriceOptions) return {}
  const { saleOrder, currency, items } = pdfData
  const { options, totals } = computeInvoicePricing(items, {
    ...saleOrder,
    freight: saleOrder.freightAndInsurance,
    currencyUnit: currency.unit,
    currencyRate: currency.rate
  }, a4PriceOptions)
  return { ...options, printedTotal: totals.grandTotalRounded }
}

export default {
  name: 'InvoiceDetailView',

  mixins: [usePaymentSubmit],

  components: {
    InvoiceVersionModal,
    InvoiceConfirmPrintModal,
    InvoicePdfPreviewModal,
    ContinuousPrintPreviewPanel,
    DeliveryConfirmPrintModal,
    GuaranteeCardPrintModal,
    CertificatePrintModal,
    ExcelExportConfirmModal,
    PaymentRecordModal,
    DeleteInvoiceReasonModal,
    SaleTeamEditModal,
    PhotoSheetDocNoModal,
    InvoiceInfoCard,
    InvoiceItemsTable,
    MaterialInvoiceItemsTable,
    PaymentSection,
    MoneySummaryCard,
    PageHeaderGeneric,
    ButtonGeneric,
    ActionMenuGeneric,
    SaleFlowManualView
  },

  data() {
    return {
      isShowManual: false,
      showPhotoSheetModal: false,
      isDownloadingImagesZip: false,
      invoiceData: null,
      invoiceItems: [],
      loadError: null,
      invoiceStore: useInvoiceApiStore(),
      certificateStore: useCertificateApiStore(),
      saleOrderStore: usrSaleOrderApiStore(),
      authStore: useAuthStore(),
      masterStore: useMasterApiStore(),
      sellerName: '',
      fromRoute: null, // Store the route we came from
      formSaleOrder: {},
      type: 'STOCK-PRODUCT',
      showVersionModal: false,
      showConfirmPrintModal: false,
      showDeliveryPrintModal: false,
      showGuaranteeModal: false,
      guaranteeHistoryVersion: 0,
      showCertificateModal: false,
      certificateHistoryVersion: 0,
      showConfirmExcelModal: false,
      showPaymentModal: false,
      showDeleteReasonModal: false,
      showSaleTeamModal: false,
      isShowPreviewModal: false,
      isPrintingA4: false,
      printHistoryVersion: 0,
      previewUrl: '',
      previewSource: 'invoice',
      lastGuaranteeCards: null,
      guaranteeCardBusy: false,
      lastCertificateData: null,
      isShowContinuousPreview: false,
      continuousPreviewModel: null,
      lastPreviewPrintData: null,
      versionList: [],
      originalInvoiceData: null,
      originalInvoiceItems: [],
      currentViewingVersion: null,
      isCancelingInvoice: false,
      isCheckingVoidDocs: false,
    }
  },

  computed: {
    isMaterial() {
      return isMaterialInvoice(this.invoiceData)
    },

    // ยอดรวมของใบแจ้งหนี้ — ต้องคิดจากตัวกลาง computeInvoiceTotals เพื่อให้เกณฑ์การปัดตรงกับใบ PDF (vatIncluded = ถอด VAT ทีละแถว ปัดครึ่งขึ้น)
    documentTotals() {
      return computeInvoiceTotals(this.invoiceItems, {
        vatIncluded: !!this.invoiceData?.vatIncluded,
        currencyRate: this.invoiceData?.currencyRate,
        currencyUnit: this.invoiceData?.currencyUnit,
        specialDiscount: this.invoiceData?.specialDiscount,
        specialAddition: this.invoiceData?.specialAddition,
        freight: this.invoiceData?.freightAndInsurance,
        vatPercent: this.invoiceData?.vatPercent
      })
    },

    totalSelectedAmount() {
      return Number(this.documentTotals.subTotal) || 0
    },

    // ยอดรวมหลังหักส่วนลดพิเศษและเพิ่มส่วนพิเศษ
    totalAfterDiscountAndAddition() {
      const baseTotal = this.totalSelectedAmount
      const afterDiscount = baseTotal - this.documentTotals.specialDiscount
      const afterAddition = afterDiscount + this.documentTotals.specialAddition
      return afterAddition
    },

    // ยอดรวมก่อน VAT (รวม Freight & Insurance แล้ว)
    totalBeforeVat() {
      return this.totalAfterDiscountAndAddition + this.documentTotals.freight
    },

    // คำนวณค่า VAT จากเปอร์เซ็นต์
    vatAmount() {
      return this.documentTotals.vatAmount
    },

    invoiceTotalExSpecial() {
      if (this.invoiceData?.vatIncluded) return this.documentTotals.grandTotalRounded
      return computeInvoiceTotalExSpecial(this.documentTotals?.subTotal, this.invoiceData?.vatPercent)
    },

    grandTotalRaw() {
      return this.documentTotals.grandTotalRaw
    },
    grandTotalRounded() {
      return this.documentTotals.grandTotalRounded
    },

    // รวมยอดจาก invoiceData.payments เสมอ (soft-deleted ถูก backend กรองออกแล้ว) — ไม่พึ่ง API แยกที่อาจไม่ sync หลังบันทึก/ลบ
    paidAmount() {
      const payments = Array.isArray(this.invoiceData?.payments) ? this.invoiceData.payments : []
      return payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
    },

    canPrintGuarantee() {
      return (
        !this.isMaterial &&
        !!this.invoiceData &&
        this.invoiceItems.length > 0 &&
        this.invoiceData.statusName !== 'Cancelled'
      )
    },

    canPrintCertificate() {
      return (
        !this.isMaterial &&
        !!this.invoiceData &&
        this.invoiceItems.length > 0 &&
        this.invoiceData.statusName !== 'Cancelled'
      )
    },

    noItemsHint() {
      return this.invoiceItems.length ? '' : this.$t('view.sale.invoiceDetail.noItemsHint')
    },

    otherDocMenuItems() {
      return [
        {
          key: 'delivery',
          icon: 'bi-truck',
          label: this.$t('view.sale.invoiceDetail.printDelivery'),
          command: this.printDeliveryNote
        },
        {
          key: 'guarantee',
          icon: 'bi-patch-check',
          label: this.$t('view.sale.invoiceDetail.printGuarantee'),
          disabled: !this.canPrintGuarantee,
          hint: this.canPrintGuarantee ? '' : this.noItemsHint || this.$t('view.sale.invoiceDetail.guaranteeNotAvailable'),
          command: this.printGuaranteeCard
        },
        {
          key: 'certificate',
          icon: 'bi-award',
          label: this.$t('view.sale.invoiceDetail.printCertificate'),
          disabled: !this.canPrintCertificate,
          hint: this.canPrintCertificate ? '' : this.noItemsHint || this.$t('view.sale.invoiceDetail.certificateNotAvailable'),
          command: this.printCertificate
        },
        {
          key: 'photo-sheet',
          icon: 'bi-images',
          label: this.$t('view.sale.invoiceDetail.printPhotoSheet'),
          disabled: !this.invoiceItems.length,
          hint: this.noItemsHint,
          command: this.printPhotoSheet
        },
        {
          key: 'photo-zip',
          icon: 'bi-download',
          label: this.$t('view.sale.invoiceDetail.downloadImagesZip'),
          disabled: !this.invoiceItems.length || this.isDownloadingImagesZip,
          hint: this.noItemsHint,
          command: this.onDownloadImagesZip
        },
        {
          key: 'summary-pdf',
          icon: 'bi-file-earmark-pdf',
          label: this.$t('view.sale.invoiceDetail.printSummaryPdf'),
          disabled: !this.invoiceItems.length,
          hint: this.noItemsHint,
          command: this.printSummary
        }
      ]
    },

    excelMenuItems() {
      return [
        {
          key: 'excel',
          icon: 'bi-file-earmark-excel',
          label: this.$t('view.sale.invoiceDetail.exportExcel'),
          command: this.exportInvoiceExcel
        },
        {
          key: 'excel-summary',
          icon: 'bi-file-earmark-excel',
          label: this.$t('view.sale.invoiceDetail.exportSummaryExcel'),
          disabled: !this.invoiceItems.length,
          hint: this.noItemsHint,
          command: this.exportSummaryExcel
        }
      ]
    },

    moreMenuItems() {
      // MATERIAL: ยกเลิกได้ทางเดียวคือ Invoice/Delete ธรรมดา (CancelWithSaleOrder/CancelAndUnconfirm ปฏิเสธ MATERIAL ที่ backend)
      // ไม่คืนสต็อกวัตถุดิบ (ตัดตอนยืนยันใบสั่งขายวัตถุดิบไปแล้ว) — ไม่มีเมนู "ยกเลิก + ปลดยืนยันสินค้า"
      if (this.isMaterial) {
        return [
          {
            key: 'cancel-group',
            label: this.$t('view.sale.invoiceDetail.menuCancelGroup'),
            items: [
              { separator: true },
              {
                key: 'cancel-invoice',
                icon: 'bi-x-circle',
                danger: true,
                disabled: this.isCancelingInvoice || this.isCheckingVoidDocs,
                label: this.$t('view.sale.invoiceDetail.cancelInvoiceOnly'),
                hint: this.$t('view.sale.invoiceDetail.cancelMaterialInvoiceHint'),
                command: this.confirmReverseInvoice
              }
            ]
          }
        ]
      }

      return [
        {
          key: 'cancel-group',
          label: this.$t('view.sale.invoiceDetail.menuCancelGroup'),
          items: [
            { separator: true },
            {
              key: 'cancel-invoice',
              icon: 'bi-x-circle',
              danger: true,
              disabled: this.isCancelingInvoice || this.isCheckingVoidDocs,
              label: this.$t('view.sale.invoiceDetail.cancelInvoiceOnly'),
              hint: this.$t('view.sale.invoiceDetail.cancelInvoiceOnlyHint'),
              command: this.confirmReverseInvoice
            },
            {
              key: 'cancel-unconfirm',
              icon: 'bi-x-octagon',
              danger: true,
              disabled: this.isCancelingInvoice || this.isCheckingVoidDocs,
              label: this.$t('view.sale.invoiceDetail.cancelInvoiceUnconfirm'),
              hint: this.$t('view.sale.invoiceDetail.cancelInvoiceUnconfirmHint'),
              command: this.confirmCancelAndUnconfirm
            }
          ]
        }
      ]
    },

    continuousPaperLabel() {
      if (!this.lastPreviewPrintData) return ''
      const taxPaper = getTaxPaperConfig(this.lastPreviewPrintData.paperSize)
      return taxPaper
        ? this.$t(taxPaper.labelKey)
        : this.$t('view.sale.invoiceDetail.paperBill')
    },

    continuousOffsetLabel() {
      if (!this.lastPreviewPrintData) return ''
      const offset = isTaxContinuousPaper(this.lastPreviewPrintData.paperSize)
        ? this.lastPreviewPrintData.continuousOffset
        : this.lastPreviewPrintData.billOffset
      return this.$t('view.sale.invoiceDetail.previewOffsetLabel', { x: offset?.x || 0, y: offset?.y || 0 })
    }
  },

  async mounted() {
    // Store the route we came from for navigation after delete
    this.fromRoute = this.$route.query.from || null
    this.sellerName = this.getDefaultSellerName()

    // Get invoice number from route query
    const invoiceNumber = this.$route.query.invoiceNumber
    if (invoiceNumber) {
      await this.loadInvoiceData(invoiceNumber)
    } else {
      this.loadError = this.$t('view.sale.invoiceDetail.error.noInvoiceNumber')
    }
  },

  methods: {
    getDefaultSellerName() {
      const u = this.authStore.getUser
      const full = [u?.firstName, u?.lastName].filter(Boolean).join(' ').trim()
      return full || u?.username || ''
    },

    async loadInvoiceData(invoiceNumber) {
      // Load Invoice data - same structure as Sale Order
      const invoiceResponse = await this.invoiceStore.fetchGet({
        formValue: { invoiceNumber: invoiceNumber }
      })

      // MATERIAL: ไม่มี SO product ผูกอยู่ — ประกอบ invoiceData/invoiceItems จาก materialItems โดยตรง
      // ห้ามเรียก SaleOrder/Get ต่อ (invoiceResponse.soNumber เป็น running ของ SM ไม่ใช่ SO → ยิง error เปล่าๆ)
      if (isMaterialInvoice(invoiceResponse)) {
        this.invoiceData = {
          ...invoiceResponse,
          vatPercent: invoiceResponse.vat || 0
        }

        if (this.invoiceData.salePerson) {
          this.sellerName = this.invoiceData.salePerson
        }

        this.invoiceItems = toMaterialInvoiceItems(invoiceResponse.materialItems, {
          vatPercent: invoiceResponse.vat,
          pieceLabel: this.$t('view.sale.materialSale.pieceUnit')
        })

        this.formSaleOrder = {
          currencyUnit: this.invoiceData.currencyUnit || 'THB',
          currencyRate: this.invoiceData.currencyRate || 1
        }

        this.originalInvoiceData = { ...this.invoiceData }
        this.originalInvoiceItems = [...this.invoiceItems]
        this.versionList = []
        return
      }

      const saleOrderData = await this.getSaleOrderData(invoiceResponse.soNumber)
      if (saleOrderData) {
        this.invoiceData = {
          ...invoiceResponse,
          vatPercent: invoiceResponse.vat || 0
        }

        // default ช่อง Seller = ผู้ขายที่บันทึกไว้กับ invoice ถ้ามี ไม่งั้น fallback เป็น user ที่ login (ผู้ใช้ยังแก้เองในกล่องพิมพ์ได้ตามเดิม)
        if (this.invoiceData.salePerson) {
          this.sellerName = this.invoiceData.salePerson
        }


        this.formSaleOrder = {
          number: saleOrderData.number || '',
          date: saleOrderData.date || new Date(),
          expectedDeliveryDate: saleOrderData.expectedDeliveryDate || null,
          quotationNumber: saleOrderData.quotationNumber || '',
          depositRequired: saleOrderData.depositRequired || false,
          priority: saleOrderData.priority || 'normal',
          remark: saleOrderData.remark || '',
          customerRemark: saleOrderData.customer?.remark || '',

          customerCode: saleOrderData.customerCode || '',
          customerName: saleOrderData.customerName || '',
          customerAddress: saleOrderData.customerAddress || '',
          customerPhone: saleOrderData.customerPhone || '',
          customerEmail: saleOrderData.customerEmail || '',

          currencyUnit: saleOrderData.currencyUnit || 'US$',
          currencyRate: saleOrderData.currencyRate || 33.0,
          markup: saleOrderData.markup || 3.5,
          goldPerOz: saleOrderData.goldPerOz || 2000,
          freight: saleOrderData.freight || 0,
          copyFreight: saleOrderData.copyFreight || 0
        }

        //console.log('saleOrderData items', saleOrderData.items)

        //this.invoiceItems = saleOrderData.items.stockItems || []

        if (saleOrderData.items) {
          if (saleOrderData.items.stockItems || saleOrderData.items.copyItems) {
            this.invoiceItems = saleOrderData.items.stockItems || []
          } else if (Array.isArray(saleOrderData.items)) {
            this.invoiceItems = saleOrderData.items.filter((item) => item.stockNumber != null)
          } else if (Array.isArray(saleOrderData.items.allItems)) {
            this.invoiceItems = saleOrderData.items.allItems.filter(
              (item) => item.stockNumber != null
            )
          }

          this.invoiceItems.forEach(ensureLineKey)

          // P4-3: ขอบเขตของ "บรรทัดที่เป็นของใบแจ้งหนี้นี้จริงๆ" ต้องยึด invoice === invoiceNumber ก่อนเสมอ
          // (ไม่ใช่ match ด้วย stockNumber ตรงๆ) กันสองบรรทัดเลขสินค้าเดียวกันที่ confirm ให้คนละ invoice หลุดมาปนกัน
          const stockConfirmPool = (saleOrderData.stockConfirm || []).filter(
            (ci) => ci.invoice === invoiceResponse.invoiceNumber
          )
          const invConfirmedPool = [...(invoiceResponse.confirmedItems || [])]

          // จับคู่กับ stockConfirmPool (ที่ scope ไว้แล้ว) ด้วย lineKey ก่อน แล้ว fallback เป็น stockNumber
          // แบบ "ใช้แล้วตัดออก" — เก็บเฉพาะ SO JSON line ที่จับคู่ได้จริง (เป็นของ invoice นี้)
          this.invoiceItems = this.invoiceItems.filter((item) => {
            let matchIndex = stockConfirmPool.findIndex(
              (ci) => ci.lineKey && item.lineKey && ci.lineKey === item.lineKey
            )
            if (matchIndex === -1) {
              matchIndex = stockConfirmPool.findIndex(
                (ci) => !ci.lineKey && ci.stockNumber === item.stockNumber
              )
            }

            if (matchIndex === -1) return false

            const [confirmedItem] = stockConfirmPool.splice(matchIndex, 1)

            item.id = confirmedItem.id
            item.stockNumber = confirmedItem.stockNumber
            item.appraisalPrice = confirmedItem.priceOrigin
            item.qty = confirmedItem.qty
            item.discountPercent = confirmedItem.discount
            item.isConfirm = true
            item.isInvoice = true
            item.invoice = invoiceResponse.invoiceNumber
            item.invoiceItem = confirmedItem.invoiceItem
            item.dkInvoiceNumber = confirmedItem.dkInvoiceNumber
            return true
          })

          this.invoiceItems.forEach((item) => {
            // earringStemSize มีเฉพาะใน Invoice/Get response (ไม่มีใน stockConfirm)
            let invMatchIndex = invConfirmedPool.findIndex(
              (ci) => ci.lineKey && item.lineKey && ci.lineKey === item.lineKey
            )
            if (invMatchIndex === -1) {
              invMatchIndex = invConfirmedPool.findIndex(
                (ci) => !ci.lineKey && ci.stockNumber === item.stockNumber
              )
            }
            if (invMatchIndex !== -1) {
              const [invConfirmed] = invConfirmedPool.splice(invMatchIndex, 1)
              if (invConfirmed.earringStemSize != null) {
                item.earringStemSize = invConfirmed.earringStemSize
              }
            }
          })
        }

      }

      // Store original data
      this.originalInvoiceData = { ...this.invoiceData }
      this.originalInvoiceItems = [...this.invoiceItems]

      // Load invoice versions
      await this.loadVersions()
    },

    async loadVersions() {
      if (!this.invoiceData || !this.invoiceData.invoiceNumber) return

      const response = await this.invoiceStore.fetchListVersions({
        formValue: {
          invoiceNumber: this.invoiceData.invoiceNumber,
          soNumber: this.invoiceData.soNumber
        }
      })

      if (response && response.data) {
        this.versionList = response.data
      }
    },

    async viewVersion(version) {
      const response = await this.invoiceStore.fetchGetVersion({
        formValue: {
          versionNumber: version.versionNumber
        }
      })

      if (response && response.data) {
        const versionData = JSON.parse(response.data)

        // Update invoice data with version data
        this.currentViewingVersion = version.versionNumber
        this.invoiceData = {
          ...this.originalInvoiceData,
          currencyUnit: versionData.currencyUnit,
          currencyRate: versionData.currencyRate,
          specialDiscount: versionData.specialDiscount,
          specialAddition: versionData.specialAddition,
          freightAndInsurance: versionData.freightAndInsurance
        }

        // Update invoice items with version items
        this.invoiceItems = versionData.items || []

        // Update form sale order currency
        this.formSaleOrder.currencyUnit = versionData.currencyUnit
        this.formSaleOrder.currencyRate = versionData.currencyRate
      }
    },

    restoreOriginalView() {
      this.currentViewingVersion = null
      this.invoiceData = { ...this.originalInvoiceData }
      this.invoiceItems = [...this.originalInvoiceItems]
      this.formSaleOrder.currencyUnit = this.originalInvoiceData.currencyUnit
      this.formSaleOrder.currencyRate = this.originalInvoiceData.currencyRate
    },

    async printVersion(version) {
      const response = await this.invoiceStore.fetchGetVersion({
        formValue: {
          versionNumber: version.versionNumber
        }
      })

      if (response && response.data) {
        const versionData = JSON.parse(response.data)
        this.generateVersionPDF(versionData)
      }
    },

    async getSaleOrderData(soNumber) {
      const response = await this.saleOrderStore.fetchGet({
        formValue: { soNumber: soNumber }
      })

      let saleOrderData = {}

      if (response) {
        saleOrderData = {
          ...response,
          number: soNumber || '',
          date: response.createDate ? new Date(response.createDate) : new Date(),
          expectedDeliveryDate: response.deliveryDate ? new Date(response.deliveryDate) : null,
          quotationNumber: response.refQuotation || null,
          depositRequired: response.depositPercent ? true : false,
          priority: response.priority,
          discount: response.discount,
          freight: response.freight,
          remark: response.remark,
          items: response.data
            ? (() => {
                try {
                  const parsedData = JSON.parse(response.data)
                  return parsedData
                } catch (e) {
                  console.error('Error parsing data:', e)
                  return []
                }
              })()
            : [],
          confirmedItems: response.stockConfirm,
          currencyUnit: response.currencyUnit,
          currencyRate: response.currencyRate,
          markup: response.markup,
          goldPerOz: response.goldRate,
          customer: {
            name: response.customerName || '',
            address: response.customerAddress || '',
            phone: response.customerTel || '',
            email: response.customerEmail || '',
            remark: response.customerRemark || ''
          }
        }
      }

      return saleOrderData
    },

    formatDate(date) {
      if (!date) return '-'
      return dayjs(date).format('DD/MM/YYYY')
    },
    formatNumber(value) {
      if (!value && value !== 0) return '0.00'
      return formatDocCurrency(value, this.invoiceData?.currencyUnit, 'en-US')
    },
    getStatusBadgeClass(status) {
      const statusMap = {
        Draft: 'badge badge-secondary',
        Confirmed: 'badge badge-success',
        Cancelled: 'badge badge-danger',
        Pending: 'badge badge-warning'
      }
      return statusMap[status] || 'badge badge-info'
    },
    calculateTotal() {
      let total = 0
      this.invoiceItems.forEach((item) => {
        total += (item.price || 0) * (item.qty || 0)
      })

      // Apply discount
      total -= this.invoiceData.discount || 0

      return total
    },

    // Weight calculation methods - same as Sale Order
    getNetWeight(items) {
      if (!items || !Array.isArray(items) || items.length === 0) return '0.00'

      return items
        .reduce((sum, item) => {
          if (!item.materials) return sum
          return (
            sum +
            item.materials.reduce((matSum, mat) => {
              return matSum + (mat.weight || 0)
            }, 0)
          )
        }, 0)
        .toFixed(2)
    },

    getGoldWeight(items) {
      if (!items || !Array.isArray(items) || items.length === 0) return '0.00'

      const mode = getDocMaterialMode(items)
      return items
        .reduce((sum, item) => {
          if (!item.materials) return sum
          return (
            sum +
            item.materials
              .filter((m) => classifyMaterial(m, mode) === 'metal')
              .reduce((matSum, mat) => matSum + (mat.weight || 0), 0)
          )
        }, 0)
        .toFixed(2)
    },

    getDiamondWeight(items) {
      if (!items || !Array.isArray(items) || items.length === 0) return '0.00'

      const mode = getDocMaterialMode(items)
      return items
        .reduce((sum, item) => {
          if (!item.materials) return sum
          return (
            sum +
            item.materials
              .filter((m) => classifyMaterial(m, mode) === 'second')
              .reduce((matSum, mat) => matSum + (mat.weight || 0), 0)
          )
        }, 0)
        .toFixed(2)
    },

    getGemWeight(items) {
      if (!items || !Array.isArray(items) || items.length === 0) return '0.00'

      const mode = getDocMaterialMode(items)
      return items
        .reduce((sum, item) => {
          if (!item.materials) return sum
          return (
            sum +
            item.materials
              .filter((m) => classifyMaterial(m, mode) === 'gem')
              .reduce((matSum, mat) => matSum + (mat.weight || 0), 0)
          )
        }, 0)
        .toFixed(2)
    },

    // Price calculation methods
    getAppraisalPrice(item) {
      return item.appraisalPrice || item.price || 0
    },

    getDiscountedPrice(item) {
      const appraisalPrice = this.getAppraisalPrice(item)
      const discountPercent = item.discountPercent || 0
      return appraisalPrice * (1 - discountPercent / 100)
    },

    getConvertedPrice(item) {
      const shapedItem = { appraisalPrice: this.getAppraisalPrice(item), discountPercent: item.discountPercent }
      if (this.invoiceData?.vatIncluded) return vatIncludedUnitEx(shapedItem)
      return convertedUnitPrice(shapedItem, this.invoiceData?.currencyRate, this.invoiceData?.currencyUnit)
    },

    getTotalConvertedPrice(item) {
      const shapedItem = {
        appraisalPrice: this.getAppraisalPrice(item),
        discountPercent: item.discountPercent,
        qty: item.qty
      }
      if (this.invoiceData?.vatIncluded) return vatIncludedRowEx(shapedItem)
      return lineAmount(shapedItem, this.invoiceData?.currencyRate, this.invoiceData?.currencyUnit)
    },

    // Sum calculation methods
    getSumAppraisalPrice(items) {
      if (!items || !Array.isArray(items) || items.length === 0) return '0.00'

      const total = items.reduce((sum, item) => {
        const price = this.getAppraisalPrice(item)
        return sum + (Number(price) || 0)
      }, 0)

      return Number(total).toFixed(2)
    },

    getSumDiscountPrice(items) {
      if (!items || !Array.isArray(items) || items.length === 0) return '0.00'

      const total = items.reduce((sum, item) => {
        const price = this.getDiscountedPrice(item)
        return sum + (Number(price) || 0)
      }, 0)

      return Number(total).toFixed(2)
    },

    getSumConvertedPrice(items) {
      if (!items || !Array.isArray(items) || items.length === 0) {
        return '0.00'
      }

      const total = items.reduce((sum, item) => {
        const price = this.getConvertedPrice(item)
        return sum + (Number(price) || 0)
      }, 0)

      return Number(total).toFixed(2)
    },

    getSumQty(items) {
      if (!items || !Array.isArray(items) || items.length === 0) return 0

      return items.reduce((sum, item) => {
        return sum + (Number(item.qty) || 0)
      }, 0)
    },

    getSumTotalConvertedPrice(items) {
      if (!items || !Array.isArray(items) || items.length === 0) {
        return '0.00'
      }

      const total = items.reduce((sum, item) => {
        const price = this.getTotalConvertedPrice(item)
        return sum + (Number(price) || 0)
      }, 0)

      return Number(total).toFixed(2)
    },

    calculateGrandTotal() {
      const total = this.invoiceItems.reduce((sum, item) => {
        return sum + this.getTotalConvertedPrice(item)
      }, 0)

      return total
    },
    goBack() {
      this.$router.back()
    },
    async reprintPDF() {
      // Open confirm print modal instead of direct print
      this.showConfirmPrintModal = true
    },
    async printDeliveryNote() {
      // Open delivery print modal instead of direct print
      this.showDeliveryPrintModal = true
    },
    printGuaranteeCard() {
      if (!this.canPrintGuarantee) {
        warning(this.$t('view.sale.invoiceDetail.guaranteeNotAvailable'), this.$t('common.label.incompleteData'))
        return
      }
      this.showGuaranteeModal = true
    },
    async handlePreviewGuarantee({ cards, signerTitle, mode = 'card-pdf', printerName = '', brand = null }) {
      try {
        const res = await guaranteeCardPdfService.generateGuaranteeCardPDF(cards, {
          preview: true,
          signerTitle,
          invoiceNumber: this.invoiceData.invoiceNumber,
          layout: 'card',
          brand
        })
        this.lastGuaranteeCards = { cards, signerTitle, mode, printerName, brand }
        this.previewSource = 'guarantee'
        this.previewUrl = res.previewUrl
        this.isShowPreviewModal = true
      } catch (err) {
        error(err.message, this.$t('view.sale.invoiceDetail.error.cannotCreatePDF'))
      }
    },
    async handleConfirmGuaranteePrint({ cards, signerTitle, mode = 'card-pdf', printerName = '', brand = null }) {
      const isCardMode = mode === 'card'
      // โหมดบัตรใช้เวลา (เช็ก bridge + render + พิมพ์) — กันกดซ้ำจนบันทึกประวัติ/พิมพ์ซ้ำ และโชว์ loading ระหว่างรอ
      if (isCardMode) {
        if (this.guaranteeCardBusy) return
        this.guaranteeCardBusy = true
        useLoadingStore().showLoading()
      }
      try {
        // โหมดบัตร: เช็ก bridge + เครื่องพิมพ์ แล้ว render PNG ให้เสร็จก่อนบันทึกประวัติ — พิมพ์ไม่ได้/render ล้มต้องไม่นับว่าออกใบรับประกันแล้ว
        let cardImages = null
        if (isCardMode) {
          const ready = await checkCardPrinterReady(printerName)
          if (!ready.ok) {
            error(this.$t(`view.sale.guaranteeCard.card.notReady.${ready.reason}`), this.$t('view.sale.guaranteeCard.title'))
            return
          }
          const rendered = await guaranteeCardPdfService.generateGuaranteeCardPDF(cards, {
            renderImages: true,
            layout: 'card',
            signerTitle,
            invoiceNumber: this.invoiceData.invoiceNumber,
            brand
          })
          cardImages = rendered.images
        }

        try {
          await this.invoiceStore.createPrintLog({
            invoiceNumber: this.invoiceData.invoiceNumber,
            invoiceRunning: this.invoiceData.invoiceNumber,
            paperType: 'guarantee-card',
            data: JSON.stringify({
              signerTitle,
              mode: isCardMode ? 'card' : 'card-pdf',
              ...(brand
                ? {
                    brand: {
                      mode: brand.mode,
                      name: brand.mode === 'report' ? '' : brand.name,
                      logoPath: brand.mode === 'report' ? null : brand.logoPath || null,
                      showManufacturer: brand.mode === 'report' ? false : brand.showManufacturer
                    }
                  }
                : {}),
              count: cards.length,
              stockNumbers: cards.map((c) => c.stockNumber),
              cards: cards.map((c) => ({
                stockNumber: c.stockNumber,
                productNumber: c.productNumber,
                code: c.code,
                goodsSpecify: c.goodsSpecify,
                goldWeight: c.goldWeight,
                gemRows: c.gemRows,
                diamondWeight: c.diamondWeight,
                diamondQuality: c.diamondQuality
              }))
            })
          }, { skipError: true })
        } catch (logError) {
          // 4xx = server ปฏิเสธ (เช่น invoice ถูกยกเลิก) — แสดงข้อความ API ครั้งเดียว หยุดโดยไม่ออก PDF
          if (isClientRejection(logError)) {
            this.showClientRejection(logError)
            return
          }
          // network/5xx — ห้ามออกใบโดยไม่มีประวัติ
          error(this.$t('view.sale.guaranteeCard.error.logFailed'), this.$t('view.sale.guaranteeCard.error.logFailedTitle'))
          return
        }

        // ปิด drawer หลังบันทึก log สำเร็จ — เช็ก/render/log ล้มผู้ใช้ยังอยู่หน้าเดิมพร้อมข้อมูลที่แก้ไว้
        if (isCardMode) this.showGuaranteeModal = false

        // log บันทึกก่อนสร้าง PDF (เลือกนับเกินดีกว่านับขาด จึงเพิ่ม version แม้ PDF ล้มเหลว)
        try {
          if (isCardMode) {
            // axios ซ่อน loading เมื่อ createPrintLog จบ — เปิดใหม่ระหว่างส่งพิมพ์
            useLoadingStore().showLoading()
            try {
              await printCardsInBatches(printerName, cardImages)
            } catch (printErr) {
              // log บันทึกไปแล้ว — แจ้งผลพิมพ์ไม่สำเร็จ (รวมกรณี bridge เก่า 404) พร้อมจำนวนใบที่พิมพ์ไปแล้วถ้าล้มกลางทาง
              const printed = printErr.printed || 0
              const key = printed > 0 ? 'partialFailed' : 'printFailedAfterLog'
              error(
                this.$t(`view.sale.guaranteeCard.card.${key}`, {
                  message: printErr.message,
                  done: printed,
                  total: cardImages.length
                }),
                this.$t('view.sale.guaranteeCard.title')
              )
              return
            }
          } else {
            await guaranteeCardPdfService.generateGuaranteeCardPDF(cards, {
              download: true,
              signerTitle,
              invoiceNumber: this.invoiceData.invoiceNumber,
              layout: 'card',
              brand
            })
          }
        } finally {
          this.guaranteeHistoryVersion++
        }

        if (isCardMode) {
          success(this.$t('view.sale.guaranteeCard.card.success', { count: cards.length }), this.$t('view.sale.guaranteeCard.title'))
        } else {
          success(this.$t('view.sale.guaranteeCard.success.generated'), this.$t('view.sale.guaranteeCard.title'))
        }
      } catch (err) {
        error(err.message, this.$t('view.sale.invoiceDetail.error.cannotCreatePDF'))
      } finally {
        if (isCardMode) {
          this.guaranteeCardBusy = false
          useLoadingStore().hideLoading()
        }
      }
    },
    // ใช้กับ call ที่ส่ง skipError: true — axios ไม่แสดง popup จึงแสดงข้อความ 4xx ของ API เองครั้งเดียว (401 axios จัดการ logout เอง)
    showClientRejection(err) {
      if (err?.response?.status === 401) return
      const data = err?.response?.data
      const message = data?.message || (data?.errors ? Object.values(data.errors).flat().join('\n') : '')
      error(message || this.$t('view.sale.invoiceDetail.error.cannotCreatePDF'))
    },
    printCertificate() {
      if (!this.canPrintCertificate) {
        warning(this.$t('view.sale.invoiceDetail.certificateNotAvailable'), this.$t('common.label.incompleteData'))
        return
      }
      this.showCertificateModal = true
    },
    async handlePreviewCertificate({ certificates, signerTitle, brand, saveBrandAsCustomerDefault }) {
      try {
        const res = await certificatePdfService.generateCertificatePDF(certificates, {
          preview: true,
          signerTitle,
          invoiceNumber: this.invoiceData.invoiceNumber,
          brand
        })
        this.lastCertificateData = { certificates, signerTitle, brand, saveBrandAsCustomerDefault }
        this.previewSource = 'certificate'
        this.previewUrl = res.previewUrl
        this.isShowPreviewModal = true
      } catch (err) {
        error(err.message, this.$t('view.sale.invoiceDetail.error.cannotCreatePDF'))
      }
    },

    async handleConfirmCertificatePrint({ certificates, signerTitle, brand, saveBrandAsCustomerDefault }) {
      const savedOk = await this.saveCertificateHistory(certificates, signerTitle, brand, saveBrandAsCustomerDefault)

      // 4xx = server ปฏิเสธ (axios-helper แสดงข้อความให้แล้ว) — ห้ามออก PDF
      if (savedOk === 'rejected') return

      if (!savedOk) {
        error(this.$t('view.sale.certificate.saveFailedMessage'), this.$t('view.sale.certificate.saveFailedTitle'))
        return
      }

      await this.finishCertificatePrint(certificates, signerTitle, brand)
    },

    async finishCertificatePrint(certificates, signerTitle, brand) {
      try {
        await certificatePdfService.generateCertificatePDF(certificates, {
          download: true,
          signerTitle,
          invoiceNumber: this.invoiceData.invoiceNumber,
          brand
        })

        this.certificateHistoryVersion++
        success(this.$t('view.sale.certificate.success.generated'), this.$t('view.sale.certificate.title'))
      } catch (err) {
        error(err.message, this.$t('view.sale.invoiceDetail.error.cannotCreatePDF'))
      }
    },

    // อัปโหลดโลโก้/รูปใหม่ (ถ้ามี) แล้วบันทึกประวัติผ่าน Certificate/Create — ห้ามมี base64 หลุดเข้า snapshot
    // คืน 'rejected' เมื่อ server ปฏิเสธ (4xx) / false เมื่อล้มเหลวอื่น (ผู้เรียกแจ้ง error และไม่ออก PDF)
    async saveCertificateHistory(certificates, signerTitle, brand, saveBrandAsCustomerDefault) {
      try {
        // โหมด dk ไม่มีตราสินค้าลูกค้า — ไม่อัปโหลดโลโก้ (แม้ผู้ใช้เคยเลือกไฟล์ไว้ตอนอยู่โหมด customer แล้วสลับกลับ)
        // และไม่บันทึก name/logoPath ทั้งใน payload และ snapshot กัน record เก็บข้อมูลลูกค้าที่ไม่ได้ใช้จริง
        const isCustomerBrand = brand.mode === 'customer'
        let logoPath = isCustomerBrand ? brand.logoPath || null : null

        if (isCustomerBrand && brand.logoFile) {
          const logoRes = await this.certificateStore.uploadImage({ file: brand.logoFile, kind: 'logo' }, { skipError: true })
          if (!logoRes?.path) return false
          logoPath = logoRes.path
        }

        const brandForSave = {
          mode: brand.mode,
          name: isCustomerBrand ? brand.name : null,
          logoPath: isCustomerBrand ? logoPath : null,
          showManufacturer: brand.showManufacturer,
          showQr: brand.showQr
        }

        const certificatePayloads = []
        for (const certificate of certificates) {
          let imagePath = null

          if (certificate.photoSource === 'new') {
            imagePath = certificate.customImagePath || null

            if (!imagePath && certificate.newPhotoFile) {
              const photoRes = await this.certificateStore.uploadImage({ file: certificate.newPhotoFile, kind: 'photo' }, { skipError: true })
              if (!photoRes?.path) return false
              imagePath = photoRes.path
            }
          }

          const snapshot = buildCertificateSnapshot(certificate, brandForSave, signerTitle, imagePath)

          certificatePayloads.push({
            certificateNo: certificate.certificateNo,
            stockNumber: certificate.stockNumber,
            itemNo: certificate.itemNo,
            imagePath,
            data: JSON.stringify(snapshot)
          })
        }

        // WALKIN เป็นรหัสที่ลูกค้าหน้าร้านหลายคนใช้ร่วมกัน (17 ชื่อ/20 invoice บน prod) — กันไว้อีกชั้นที่นี่
        // ไม่ให้บันทึกเป็นค่าเริ่มต้นของลูกค้ารายนี้เด็ดขาด แม้ payload จากหน้าจอจะส่ง true มาก็ตาม
        const saveDefault = isWalkInCustomer(this.invoiceData.customerCode) ? false : saveBrandAsCustomerDefault

        const createRes = await this.certificateStore.createCertificates({
          invoiceNumber: this.invoiceData.invoiceNumber,
          customerCode: this.invoiceData.customerCode,
          signerTitle,
          brand: brandForSave,
          saveBrandAsCustomerDefault: saveDefault,
          certificates: certificatePayloads
        }, { skipError: true })

        return !!createRes
      } catch (saveError) {
        // ตั้งใจ: 4xx จาก upload รูปก็หยุดเหมือนกัน (แสดงข้อความ API ครั้งเดียว) ไม่ใช่เฉพาะตอนสร้างใบรับรอง — 5xx/network ไม่มี popup ทั่วไป ผู้เรียกแสดง error และไม่ออก PDF
        if (isClientRejection(saveError)) {
          this.showClientRejection(saveError)
          return 'rejected'
        }
        return false
      }
    },
    async exportInvoiceExcel() {
      // Open confirm excel modal instead of direct export
      this.showConfirmExcelModal = true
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

    // ตัวหารสกุลเงินของหน้านี้คือ currencyRate
    buildSummaryOptions(productTypeLabels) {
      return {
        items: this.invoiceItems,
        customer: {
          name: this.invoiceData.customerName,
          address: this.invoiceData.customerAddress,
          tel: this.invoiceData.customerTel,
          email: this.invoiceData.customerEmail,
          phone: this.invoiceData.customerTel,
          taxId: this.invoiceData.customerTaxId
        },
        documentDate: this.invoiceData.invoiceDate || this.invoiceData.createDate,
        documentTitle: this.$t('view.sale.invoiceDetail.summaryTitle'),
        documentNumber: this.invoiceData.invoiceNumber,
        currencyUnit: this.invoiceData.currencyUnit,
        divisor: this.invoiceData.currencyRate || 1,
        productTypeLabels
      }
    },
    printPhotoSheet() {
      this.showPhotoSheetModal = true
    },
    async onPhotoSheetConfirm(docNo, { perPage } = {}) {
      await generatePhotoSheetPdf({ docNo, items: this.invoiceItems, perPage })
      success(this.$t('view.sale.invoiceDetail.success.photoSheet'))
    },
    async onDownloadImagesZip() {
      this.isDownloadingImagesZip = true
      try {
        const result = await downloadItemImagesZip({ docNo: this.invoiceData.invoiceNumber, items: this.invoiceItems, nameBy: 'seq' })
        if (result.ok === 0) {
          warning(this.$t('view.sale.invoiceDetail.zipNoImages'))
          return
        }
        const message = this.$t('view.sale.invoiceDetail.zipSuccess', { ok: result.ok })
        if (result.failed === 0) {
          success(message)
          return
        }
        const { text, rest } = summarizeFailedCodes(result.failedCodes)
        let detail = this.$t('view.sale.invoiceDetail.zipFailedSuffix', { failed: result.failed, codes: text })
        if (rest > 0) detail += this.$t('view.sale.invoiceDetail.zipMoreCodes', { n: rest })
        warning(message + detail)
      } catch (e) {
        error(e?.message || String(e))
      } finally {
        this.isDownloadingImagesZip = false
      }
    },
    async printSummary() {
      const productTypeLabels = await this.loadProductTypeLabels()
      const builder = new SaleSummaryPdfBuilder(this.buildSummaryOptions(productTypeLabels))
      await builder.downloadPDF()
      success(this.$t('view.sale.invoiceDetail.success.summaryPdf'), 'Summary PDF')
    },
    async exportSummaryExcel() {
      const productTypeLabels = await this.loadProductTypeLabels()
      const builder = new SaleSummaryExcelBuilder(this.buildSummaryOptions(productTypeLabels))
      await builder.downloadExcel()
      success(this.$t('view.sale.invoiceDetail.success.summaryExcel'), 'Summary Excel')
    },
    async handleConfirmExcelExport({ documentNumber, documentDate }) {
      const excelData = {
        saleOrder: {
          soNumber: this.invoiceData.soNumber,
          date: this.invoiceData.createDate,
          expectedDeliveryDate: this.invoiceData.deliveryDate,
          paymentTerms: this.invoiceData.paymentName,
          depositPercent: this.invoiceData.depositPercent,
          remark: this.invoiceData.remark,
          salePerson: this.invoiceData.salePerson,
          saleSupport: this.invoiceData.saleSupport,
          specialDiscount: this.invoiceData.specialDiscount || 0,
          specialAddition: this.invoiceData.specialAddition || 0,
          freightAndInsurance: this.invoiceData.freightAndInsurance || 0,
          vatPercent: this.invoiceData.vatPercent || this.invoiceData.vat || 0,
          vatIncluded: !!this.invoiceData.vatIncluded
        },
        customer: {
          name: this.invoiceData.customerName,
          address: this.invoiceData.customerAddress,
          tel: this.invoiceData.customerTel,
          email: this.invoiceData.customerEmail,
          phone: this.invoiceData.customerTel
        },
        currency: {
          unit: this.invoiceData.currencyUnit || 'THB',
          rate: this.invoiceData.currencyRate || 1
        },
        items: this.invoiceItems
      }

      const options = {
        invoiceNo: documentNumber,
        invoiceDate: dayjs(documentDate),
        download: true
      }

      await invoiceExcelService.generateInvoiceExcel(excelData, options)
      success(this.$t('view.sale.invoiceDetail.success.exportExcel'), 'Invoice Excel')
    },
    async handleConfirmDeliveryPrint(printData) {
      if (!printData || !printData.deliveryNumber) {
        error(this.$t('view.sale.invoiceDetail.error.noDeliveryNote'), this.$t('view.sale.invoiceDetail.error.cannotCreatePDF'))
        return
      }

      {
        // Prepare data for Delivery Note PDF generation
        const deliveryData = {
          saleOrder: {
            soNumber: this.invoiceData.soNumber,
            date: this.invoiceData.createDate,
            expectedDeliveryDate: this.invoiceData.deliveryDate,
            paymentTerms: this.invoiceData.paymentName,
            depositPercent: this.invoiceData.depositPercent,
            remark: this.invoiceData.remark,
            salePerson: this.invoiceData.salePerson,
            saleSupport: this.invoiceData.saleSupport
          },
          customer: {
            name: this.invoiceData.customerName,
            address: this.invoiceData.customerAddress,
            tel: this.invoiceData.customerTel,
            email: this.invoiceData.customerEmail,
            phone: this.invoiceData.customerTel
          },
          currency: {
            unit: this.invoiceData.currencyUnit || 'THB',
            rate: this.invoiceData.currencyRate || 1
          },
          items: this.invoiceItems
        }

        // Format date properly
        let formattedDate
        if (printData.deliveryDate instanceof Date) {
          formattedDate = dayjs(printData.deliveryDate)
        } else {
          formattedDate = dayjs(printData.deliveryDate)
        }

        const options = {
          deliveryNo: printData.deliveryNumber,
          deliveryDate: formattedDate,
          download: true,
          open: false
        }

        await deliveryPdfService.generateDeliveryPDF(deliveryData, options)
        success(this.$t('view.sale.invoiceDetail.success.deliveryNotePDF'), 'Delivery Note')
      }
    },
    getImageUrl(imagePath) {
      if (!imagePath) return ''
      // Construct full image URL based on API base path
      // Adjust this path according to your API configuration
      const baseUrl = this.$store.state.apiBaseUrl || 'https://localhost:49153'
      return `${baseUrl}/Images/Stock/${imagePath}`
    },
    handleImageError(event) {
      // Hide broken image or show placeholder
      event.target.style.display = 'none'
    },
    async buildVoidDocsLines() {
      const counts = await fetchVoidDocCounts({
        certificateStore: this.certificateStore,
        invoiceStore: this.invoiceStore,
        invoiceNumber: this.invoiceData.invoiceNumber
      })
      if (!counts.certificateCount && !counts.guaranteeCount) return []
      const certList = counts.certificateCount
        ? formatCertificateNos(counts.certificateNos, (count) =>
            this.$t('view.sale.invoiceDetail.confirm.cancelVoidMore', { count })
          )
        : ''
      return [
        buildVoidDocsHtml({
          docsMsg: this.$t('view.sale.invoiceDetail.confirm.cancelVoidDocs', {
            cert: counts.certificateCount,
            guarantee: counts.guaranteeCount
          }),
          certLabel: this.$t('view.sale.invoiceDetail.confirm.cancelVoidCertNos'),
          certList
        })
      ]
    },
    async confirmReverseInvoice() {
      const baseMessage = this.isMaterial
        ? this.$t('view.sale.invoiceDetail.confirm.cancelMaterialInvoice')
        : this.$t('view.sale.invoiceDetail.confirm.cancelInvoice')
      if (this.isCheckingVoidDocs || this.isCancelingInvoice) return
      this.isCheckingVoidDocs = true
      let voidLines
      try {
        voidLines = await this.buildVoidDocsLines()
      } finally {
        this.isCheckingVoidDocs = false
      }
      const message = [baseMessage, ...voidLines].join('<br/>')

      confirmThenSubmit(
        message,
        this.$t('view.sale.invoiceDetail.confirm.cancelInvoiceTitle'),
        () => {
          this.showDeleteReasonModal = true
        },
        { confirmText: this.$t('common.btn.confirm'), cancelText: this.$t('common.btn.cancel') },
        'warning'
      )
    },
    onConfirmDeleteReason(reason) {
      this.showDeleteReasonModal = false
      this.reverseInvoice(reason)
    },
    async reverseInvoice(deleteReason) {
      // U4: กันกดยกเลิก invoice ซ้ำระหว่างรอ API
      if (this.isCancelingInvoice) return

      if (!this.invoiceData || !this.invoiceData.invoiceNumber) {
        error(this.$t('view.sale.invoiceDetail.error.noInvoiceData'), this.$t('view.sale.invoiceDetail.error.cannotCancel'))
        return
      }

      this.isCancelingInvoice = true

      try {
        await this.invoiceStore.fetchDelete({
          formValue: { invoiceNumber: this.invoiceData.invoiceNumber, deleteReason }
        })

        success(this.$t('view.sale.invoiceDetail.success.cancelInvoice'), this.$t('view.sale.invoiceDetail.success.cancelInvoiceTitle'))

        if (this.fromRoute === 'sale-order' && this.invoiceData.soNumber) {
          this.$router.push({
            path: '/sale-order',
            query: { soNumber: this.invoiceData.soNumber, mode: 'view' }
          })
        } else {
          this.$router.back()
        }
      } finally {
        this.isCancelingInvoice = false
      }
    },
    async confirmCancelAndUnconfirm() {
      if (this.isCheckingVoidDocs || this.isCancelingInvoice) return
      const lines = [
        this.$t('view.sale.invoiceDetail.confirm.cancelInvoiceUnconfirm', {
          invoiceNumber: this.invoiceData.invoiceNumber,
          soNumber: this.invoiceData.soNumber,
          count: this.invoiceItems.length
        })
      ]

      if (this.paidAmount > 0) {
        lines.push(
          this.$t('view.sale.invoiceDetail.confirm.cancelPaymentWarning', {
            amount: this.formatNumber(this.paidAmount),
            currency: this.invoiceData.currencyUnit
          })
        )
      }

      this.isCheckingVoidDocs = true
      try {
        lines.push(...(await this.buildVoidDocsLines()))
      } finally {
        this.isCheckingVoidDocs = false
      }

      lines.push(this.$t('view.sale.invoiceDetail.confirm.cancelIrreversible'))

      confirmThenSubmit(
        lines.join('<br/>'),
        this.$t('view.sale.invoiceDetail.confirm.cancelInvoiceUnconfirmTitle'),
        async () => {
          await this.cancelAndUnconfirmInvoice()
        },
        { confirmText: this.$t('common.btn.confirm'), cancelText: this.$t('common.btn.cancel') },
        'warning'
      )
    },
    async cancelAndUnconfirmInvoice() {
      // U4: กันกดยกเลิก+ถอนยืนยัน invoice ซ้ำระหว่างรอ API
      if (this.isCancelingInvoice) return

      if (!this.invoiceData || !this.invoiceData.invoiceNumber) {
        error(this.$t('view.sale.invoiceDetail.error.noInvoiceData'), this.$t('view.sale.invoiceDetail.error.cannotCancel'))
        return
      }

      this.isCancelingInvoice = true

      try {
        const res = await this.invoiceStore.fetchCancelAndUnconfirm({
          invoiceNumber: this.invoiceData.invoiceNumber
        })
        if (!res) return

        const count = res.unconfirmedItemCount ?? this.invoiceItems.length
        success(
          this.$t('view.sale.invoiceDetail.success.cancelInvoiceUnconfirm', { count }),
          this.$t('view.sale.invoiceDetail.success.cancelInvoiceUnconfirmTitle')
        )

        this.$router.push({
          path: '/sale-order',
          query: { soNumber: res.soNumber || this.invoiceData.soNumber, mode: 'view' }
        })
      } finally {
        this.isCancelingInvoice = false
      }
    },
    openVersionModal() {
      this.showVersionModal = true
    },
    async handleSaveVersion() {
      await this.loadVersions()
      this.showVersionModal = false
    },
    handlePreviewVersion(versionData) {
      this.generateVersionPDF(versionData)
    },
    async handleConfirmPrint(printData) {
      if (!printData || !printData.invoiceNumber) {
        error(this.$t('view.sale.invoiceDetail.error.noInvoiceData'), this.$t('view.sale.invoiceDetail.error.cannotCreatePDF'))
        return
      }

      this.sellerName = printData.sellerName || this.sellerName

      {
        const formattedDate = dayjs(printData.invoiceDate)

        // Prepare data for PDF generation with modified invoice number and date
        const pdfData = {
          saleOrder: {
            soNumber: this.invoiceData.soNumber,
            date: this.invoiceData.createDate,
            expectedDeliveryDate: this.invoiceData.deliveryDate,
            paymentTerms: this.invoiceData.paymentName,
            depositPercent: this.invoiceData.depositPercent,
            remark: this.invoiceData.remark,
            salePerson: this.invoiceData.salePerson,
            saleSupport: this.invoiceData.saleSupport,
            specialDiscount: this.invoiceData.specialDiscount || 0,
            specialAddition: this.invoiceData.specialAddition || 0,
            freightAndInsurance: this.invoiceData.freightAndInsurance || 0,
            createDate: this.invoiceData.createDate,
            paymentDay: this.invoiceData.paymentDay,
            deposit: this.invoiceData.deposit || 0,
            amountPaid: Array.isArray(this.invoiceData.payments)
              ? this.invoiceData.payments.reduce((s, p) => s + (Number(p.amount) || 0), 0)
              : 0,
            vatPercent: this.invoiceData.vatPercent !== undefined ? this.invoiceData.vatPercent : this.invoiceData.vat,
            vatIncluded: !!this.invoiceData.vatIncluded,
            // MATERIAL: หัวใบอ้างอิงเลขที่ใบสั่งขายวัตถุดิบ (document no. ที่ user เห็น ไม่ใช่ running) แทน SO No.
            ...(this.isMaterial ? { refLabel: 'Ref. No.:', refNumber: this.invoiceData.materialSaleDocumentNo } : {})
          },
          customer: {
            name: this.invoiceData.customerName,
            address: this.invoiceData.customerAddress,
            tel: this.invoiceData.customerTel,
            email: this.invoiceData.customerEmail,
            phone: this.invoiceData.customerTel,
            taxId: this.invoiceData.customerTaxId
          },
          currency: {
            unit: this.invoiceData.currencyUnit || 'THB',
            rate: this.invoiceData.currencyRate || 1
          },
          items: this.invoiceItems
        }

        const options = {
          invoiceNo: printData.invoiceNumber,
          invoiceDate: formattedDate,
          download: true,
          open: false,
          showCifLabel: this.isMaterial ? false : (printData.showCifLabel !== undefined ? printData.showCifLabel : true),
          hideCompanyHeader: printData.hideCompanyHeader || false,
          showImages: printData.showImages !== false,
          showDecimals: printData.showDecimals,
          mergeSilverLines: printData.invoiceTemplate !== 'summary' && printData.mergeSilverLines === true,
          itemsPerPage: Number(printData.itemsPerPage) || 10,
          a4PriceOptions: printData.a4PriceOptions
        }

        if (isTaxContinuousPaper(printData.paperSize) || printData.paperSize === 'bill') {
          const { printGeneric } = await import('@/services/api/print-bridge-service.js')
          const { buildContinuousPrintModel, withBridgeDiagnostics } = await import('@/services/helper/print/continuous-print-payload.js')
          const { model, logPayload } = await buildContinuousPrintModel(printData.paperSize, {
            invoiceData: this.invoiceData,
            invoiceItems: this.invoiceItems,
            printData,
            invoiceNo: options.invoiceNo,
            invoiceDate: options.invoiceDate
          })
          const bridgeResult = await printGeneric(model)
          const taxPaper = getTaxPaperConfig(printData.paperSize)
          const successKey = taxPaper
            ? taxPaper.successKey
            : 'view.sale.invoiceDetail.success.printBill'
          success(this.$t(successKey), 'Bridge GDI')
          this.invoiceStore.createPrintLog({
            invoiceNumber: printData.invoiceNumber,
            invoiceRunning: this.invoiceData.invoiceNumber,
            paperType: taxPaper ? taxPaper.logPaperType : 'bill',
            data: JSON.stringify(withBridgeDiagnostics(logPayload, bridgeResult))
          })
          return
        }

        return await this.printA4Invoice(printData, pdfData, options)
      }
    },
    // บันทึกประวัติให้สำเร็จก่อนออกใบ — ไม่มีประวัติ ห้ามได้ใบ
    async printA4Invoice(printData, pdfData, options) {
      if (this.isPrintingA4) return false
      this.isPrintingA4 = true
      useLoadingStore().showLoading()
      try {
        try {
          await this.invoiceStore.createPrintLog({
            invoiceNumber: printData.invoiceNumber,
            invoiceRunning: this.invoiceData.invoiceNumber,
            paperType: printData.invoiceTemplate === 'summary' ? 'a4-summary' : 'a4',
            data: JSON.stringify({ flags: null, billOffset: null, continuousOffset: null, printerName: printData.printerName, template: printData.invoiceTemplate, mergeSilverLines: options.mergeSilverLines, showImages: options.showImages, ...a4PriceLogFields(pdfData, options.a4PriceOptions) })
          }, { skipError: true })
        } catch (logError) {
          if (isClientRejection(logError)) {
            this.showClientRejection(logError)
            return false
          }
          error(this.$t('view.sale.invoiceDetail.error.printLogFailed'), this.$t('view.sale.invoiceDetail.error.printLogFailedTitle'))
          return false
        }

        try {
          // โหลดข้อมูลบริษัท (cache) ก่อน แล้วเปิด loading ใหม่ — axios ซ่อน loading เมื่อ request จบ ต้องยังแสดงระหว่างสร้าง PDF
          await loadCompanyInfo()
          useLoadingStore().showLoading()
          if (printData.invoiceTemplate === 'summary') {
            await invoiceSummaryPdfService.generateInvoiceSummaryPDF(pdfData, options)
          } else {
            await invoicePdfService.generateInvoicePDF(pdfData, {
              ...options,
              sellerName: this.sellerName,
              supportName: this.invoiceData?.saleSupport || '',
              showSeller: printData.showSeller !== undefined ? printData.showSeller : true
            })
          }
        } catch {
          // ประวัติถูกบันทึกแล้ว — ให้ drawer ที่ยังเปิดโหลดรายการใหม่
          this.printHistoryVersion++
          error(this.$t('view.sale.invoiceDetail.error.pdfFailedAfterLog'), this.$t('view.sale.invoiceDetail.error.cannotCreatePDF'))
          return false
        }

        this.showConfirmPrintModal = false
        success(this.$t('view.sale.invoiceDetail.success.createPDF'), 'Invoice PDF')
        return true
      } finally {
        this.isPrintingA4 = false
        useLoadingStore().hideLoading()
      }
    },
    async handlePreviewPrint(printData) {
      if (!printData || !printData.invoiceNumber) return

      this.sellerName = printData.sellerName || this.sellerName

      if (printData.paperSize !== 'a4') {
        if (this.isShowPreviewModal) {
          this.closePreviewModal()
        }

        const continuousDate = dayjs(printData.invoiceDate)
        const { buildContinuousPrintModel } = await import('@/services/helper/print/continuous-print-payload.js')
        const { model } = await buildContinuousPrintModel(printData.paperSize, {
          invoiceData: this.invoiceData,
          invoiceItems: this.invoiceItems,
          printData,
          invoiceNo: printData.invoiceNumber,
          invoiceDate: continuousDate
        })
        this.continuousPreviewModel = model
        this.lastPreviewPrintData = printData
        this.isShowContinuousPreview = true
        return
      }

      this.closeContinuousPreview()

      const formattedDate = dayjs(printData.invoiceDate)

      const pdfData = {
        saleOrder: {
          soNumber: this.invoiceData.soNumber,
          date: this.invoiceData.createDate,
          expectedDeliveryDate: this.invoiceData.deliveryDate,
          paymentTerms: this.invoiceData.paymentName,
          depositPercent: this.invoiceData.depositPercent,
          remark: this.invoiceData.remark,
          salePerson: this.invoiceData.salePerson,
          saleSupport: this.invoiceData.saleSupport,
          specialDiscount: this.invoiceData.specialDiscount || 0,
          specialAddition: this.invoiceData.specialAddition || 0,
          freightAndInsurance: this.invoiceData.freightAndInsurance || 0,
          createDate: this.invoiceData.createDate,
          paymentDay: this.invoiceData.paymentDay,
          deposit: this.invoiceData.deposit || 0,
          amountPaid: Array.isArray(this.invoiceData.payments)
            ? this.invoiceData.payments.reduce((s, p) => s + (Number(p.amount) || 0), 0)
            : 0,
          vatPercent: this.invoiceData.vatPercent !== undefined ? this.invoiceData.vatPercent : this.invoiceData.vat,
          vatIncluded: !!this.invoiceData.vatIncluded,
          // MATERIAL: หัวใบอ้างอิงเลขที่ใบสั่งขายวัตถุดิบ (document no. ที่ user เห็น ไม่ใช่ running) แทน SO No.
          ...(this.isMaterial ? { refLabel: 'Ref. No.:', refNumber: this.invoiceData.materialSaleDocumentNo } : {})
        },
        customer: {
          name: this.invoiceData.customerName,
          address: this.invoiceData.customerAddress,
          tel: this.invoiceData.customerTel,
          email: this.invoiceData.customerEmail,
          phone: this.invoiceData.customerTel,
          taxId: this.invoiceData.customerTaxId
        },
        currency: {
          unit: this.invoiceData.currencyUnit || 'THB',
          rate: this.invoiceData.currencyRate || 1
        },
        items: this.invoiceItems
      }

      const options = {
        invoiceNo: printData.invoiceNumber,
        invoiceDate: formattedDate,
        download: false,
        open: false,
        preview: true,
        showCifLabel: this.isMaterial ? false : (printData.showCifLabel !== undefined ? printData.showCifLabel : true),
        hideCompanyHeader: printData.hideCompanyHeader || false,
        showImages: printData.showImages !== false,
        showDecimals: printData.showDecimals,
        mergeSilverLines: printData.invoiceTemplate !== 'summary' && printData.mergeSilverLines === true,
        itemsPerPage: Number(printData.itemsPerPage) || 10,
        a4PriceOptions: printData.a4PriceOptions
      }

      const res = printData.invoiceTemplate === 'summary'
        ? await invoiceSummaryPdfService.generateInvoiceSummaryPDF(pdfData, options)
        : await invoicePdfService.generateInvoicePDF(pdfData, {
            ...options,
            sellerName: this.sellerName,
            supportName: this.invoiceData?.saleSupport || '',
            showSeller: printData.showSeller !== undefined ? printData.showSeller : true
          })
      this.previewUrl = res.previewUrl
      this.lastPreviewPrintData = printData
      this.previewSource = 'invoice'
      this.isShowPreviewModal = true
    },

    closePreviewModal() {
      if (this.previewUrl) {
        URL.revokeObjectURL(this.previewUrl)
      }
      this.previewUrl = ''
      this.isShowPreviewModal = false
      this.previewSource = 'invoice'
    },

    async handlePreviewDownload() {
      if (this.previewSource === 'guarantee') {
        this.handleConfirmGuaranteePrint(this.lastGuaranteeCards)
      } else if (this.previewSource === 'certificate') {
        this.handleConfirmCertificatePrint(this.lastCertificateData)
      } else {
        const issued = await this.handleConfirmPrint(this.lastPreviewPrintData)
        if (!issued) return
      }
      this.closePreviewModal()
    },

    closeContinuousPreview() {
      this.isShowContinuousPreview = false
      this.continuousPreviewModel = null
    },

    async handleContinuousPrintNow() {
      await this.handleConfirmPrint(this.lastPreviewPrintData)
      this.closeContinuousPreview()
    },

    // PDF เวอร์ชันไม่บันทึกประวัติการพิมพ์ จึงเปิดแบบมีลายน้ำเท่านั้น
    async generateVersionPDF(versionData) {
      {
        const pdfData = {
          saleOrder: {
            soNumber: this.invoiceData.soNumber,
            date: this.invoiceData.createDate,
            expectedDeliveryDate: this.invoiceData.deliveryDate,
            paymentTerms: this.invoiceData.paymentName,
            depositPercent: this.invoiceData.depositPercent,
            remark: this.invoiceData.remark,
            // Use version data for financial calculations
            specialDiscount: versionData.specialDiscount || 0,
            specialAddition: versionData.specialAddition || 0,
            freightAndInsurance: versionData.freightAndInsurance || 0,
            vatIncluded: !!this.invoiceData.vatIncluded
          },
          customer: {
            name: this.invoiceData.customerName,
            address: this.invoiceData.customerAddress,
            tel: this.invoiceData.customerTel,
            email: this.invoiceData.customerEmail,
            phone: this.invoiceData.customerTel
          },
          currency: {
            unit: versionData.currencyUnit || 'THB',
            rate: versionData.currencyRate || 1
          },
          // Use version items instead of original items
          items: versionData.items
        }

        const pdfOptions = {
          invoiceNo: `${this.invoiceData.invoiceNumber}-V${versionData.versionNumber}`,
          invoiceDate: dayjs(this.invoiceData.createDate),
          sellerName: this.sellerName,
          showSeller: true,
          download: false,
          open: true,
          watermark: true
        }

        await invoicePdfService.generateInvoicePDF(pdfData, pdfOptions)
      }
    },
    // ==================== Payment (usePaymentSubmit) ====================
    async reloadPaymentInvoice(invoiceNumber) {
      const previous = this.invoiceData
      await this.loadInvoiceData(invoiceNumber)
      // โหลด SO ไม่สำเร็จ loadInvoiceData จะคง invoiceData เดิมไว้ ยอดในนั้นเก่าแล้ว
      return this.invoiceData !== previous
    },

    setPaymentFormVisible(visible) {
      this.showPaymentModal = visible
    },

    isPaymentFormVisible() {
      return this.showPaymentModal
    },

    paymentMessages() {
      return {
        recorded: this.$t('view.sale.invoiceDetail.success.recordPayment'),
        previousRecorded: this.$t('view.sale.invoiceDetail.success.previousPaymentRecorded'),
        outcomeUnknown: this.$t('view.sale.invoiceDetail.validation.paymentOutcomeUnknown')
      }
    },

    confirmDeletePayment(paymentData) {
      confirmThenSubmit(
        this.$t('view.sale.invoiceDetail.confirm.deletePayment', { amount: this.formatNumber(paymentData.amount), currency: paymentData.currencyUnit }),
        this.$t('view.sale.invoiceDetail.confirm.deletePaymentTitle'),
        async () => {
          await this.deletePayment(paymentData)
        },
        { confirmText: this.$t('common.btn.confirm'), cancelText: this.$t('common.btn.cancel') },
        'warning'
      )
    },

    async deletePayment(paymentData) {
      if (!paymentData || !paymentData.running) {
        error(this.$t('view.sale.invoiceDetail.error.noPaymentData'), this.$t('view.sale.invoiceDetail.error.cannotDelete'))
        return
      }

      await this.invoiceStore.deletePayment({
        formValue: { paymentRunning: paymentData.running }
      })

      success(this.$t('view.sale.invoiceDetail.success.deletePayment'), this.$t('view.sale.invoiceDetail.success.deletePaymentTitle'))

      await this.loadInvoiceData(this.invoiceData.invoiceNumber)
    },

    async handleSaleTeamSaved(res) {
      this.showSaleTeamModal = false
      await this.loadInvoiceData(this.invoiceData.invoiceNumber)

      // ตั้ง sellerName ตรงนี้เฉพาะเส้นทางแก้ผู้ขายเท่านั้น (ไม่ใส่ใน loadInvoiceData เพราะถูกเรียกซ้ำ
      // หลังบันทึก/ลบรับเงินด้วย — ถ้าใบไม่มี salePerson แล้วผู้ใช้เคยพิมพ์ชื่อ Seller เองตอนพิมพ์เอกสาร
      // จะโดนรีเซ็ตทิ้งทั้งที่ไม่ได้ตั้งใจแก้ผู้ขาย) รวมกรณีลบชื่อออก (res.salePerson เป็น null) ต้อง fallback เป็น default
      this.sellerName = res?.salePerson || this.getDefaultSellerName()

      success(
        this.$t('view.sale.invoiceDetail.saleTeamSaved', { count: res?.updatedInvoiceCount ?? 0 }),
        this.$t('view.sale.invoiceDetail.editSaleTeamTitle')
      )
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';

.app-container {
  padding: 1rem;
}

.card-container {
  background: var(--color-card-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-sm);
}

.card-header {
  background: var(--base-font-color);
  border-bottom: 1px solid var(--color-border);
  border-radius: var(--radius-sm) var(--radius-sm) 0 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  font-weight: 300;
  color: white;
}

.card-body {
  padding: 1rem;
}

.form-control-plaintext {
  padding-top: 0.375rem;
  padding-bottom: 0.375rem;
  margin-bottom: 0;
  line-height: 1.5;
}

.badge {
  font-size: 0.875rem;
  padding: 0.375rem 0.75rem;
}

// Material cell styling for table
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
  word-wrap: break-word;
  overflow-wrap: break-word;
}

.material-typecode-gold {
  flex: 5;
  text-align: left;
  margin-right: 0.5rem;
  min-width: 40px;
  word-wrap: break-word;
  overflow-wrap: break-word;
  color: #d4af37;
  font-weight: 600;
}

.material-weight {
  flex: 3;
  text-align: right;
  min-width: 60px;
  margin-left: auto;
  font-weight: 500;
}

// Table styling - same as Sale Order
:deep(.p-datatable-thead > tr > th) {
  text-align: center;
  vertical-align: middle;
  padding: 0.75rem 0.5rem;
  font-weight: 600;
}

:deep(.p-datatable-tbody > tr > td) {
  vertical-align: top;
  padding: 0.5rem;
}

:deep(.p-datatable-tfoot > tr > td) {
  vertical-align: middle;
  padding: 0.5rem;
  font-weight: 500;
}

.qty-container {
  text-align: right;
  min-width: 80px;
}

.text-right {
  text-align: right;
}

.type-container {
  font-size: 13px;
  font-weight: bold;
  color: var(--base-font-color);
  padding: 5px;
}

.qty-container {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-right: 5px;
}

// Invoice Version List styles
.version-list {
  max-height: calc(100vh - 300px);
  overflow-y: auto;
}

.version-item {
  padding: var(--sp-md);
  margin-bottom: var(--sp-sm);
  background: var(--color-highlight-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: var(--color-border);
    border-color: var(--base-font-color);
    box-shadow: var(--shadow-sm);
  }

  .version-number {
    font-weight: 600;
    color: var(--base-font-color);
    font-size: 0.9rem;
    margin-bottom: 0.25rem;
  }

  .version-meta {
    font-size: 0.75rem;
    line-height: 1.4;
  }

  .version-actions {
    margin-left: 0.5rem;

    .btn {
      padding: 0.25rem 0.5rem;
      font-size: 0.875rem;
    }
  }
}

.form-content-payment-container {
  display: grid;
  grid-template-columns: 1fr 4fr;
  gap: var(--sp-sm);

  > * {
    min-width: 0;
  }

  @media (max-width: 1024px) {
    grid-template-columns: 1fr;
  }
}

.form-content-payment-container--full {
  grid-template-columns: 1fr;
}
</style>
