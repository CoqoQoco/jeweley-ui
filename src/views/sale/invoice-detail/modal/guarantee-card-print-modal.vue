<template>
  <DrawerGeneric
    :show="isShowModal"
    width="760px"
    :isShowActionPart="true"
    headerVariant="main"
    @close="closeModal"
  >
    <template #title>
      <span class="drawer-print-title">
        <i class="bi bi-patch-check mr-2"></i>
        {{ $t('view.sale.guaranteeCard.title') }}
      </span>
    </template>

    <template #content>
      <div class="guarantee-card-print-container p-3">
        <!-- Info Container -->
        <div class="filter-container-search mb-3">
          <div class="p-3">
            <div class="info-grid mb-2">
              <div>
                <span class="info-label-sm">{{ $t('view.sale.guaranteeCard.invoiceNumber') }}</span>
                <div class="info-value-sm">{{ invoiceData?.invoiceNumber || '-' }}</div>
              </div>
              <div>
                <span class="info-label-sm">{{ $t('view.sale.guaranteeCard.customer') }}</span>
                <div class="info-value-sm">{{ invoiceData?.customerName || '-' }}</div>
              </div>
              <div>
                <span class="info-label-sm">{{ $t('view.sale.guaranteeCard.itemsCount') }}</span>
                <div class="info-value-sm">{{ cards.length }}</div>
              </div>
            </div>
            <div class="d-flex align-items-start">
              <i class="bi bi-info-circle text-info mr-2 info-icon"></i>
              <div v-if="isCardPdfMode" class="info-text">
                <p class="mb-1">{{ $t('view.sale.guaranteeCard.card.pdfHintIntro') }}</p>
                <ul class="mb-0">
                  <li v-for="key in pdfHintKeys" :key="key">{{ $t(`view.sale.guaranteeCard.card.${key}`) }}</li>
                </ul>
              </div>
              <p v-else class="mb-0 info-text">
                {{ $t('view.sale.guaranteeCard.card.hint') }}
              </p>
            </div>
          </div>
        </div>

        <!-- Output Container -->
        <div class="filter-container mb-3">
          <div class="p-3">
            <FormFieldGeneric :label="$t('view.sale.guaranteeCard.card.outputLabel')">
              <RadioGroupGeneric v-model="outputMode" :options="outputOptions" optionValue="value" inline />
            </FormFieldGeneric>
            <FormFieldGeneric :label="$t('view.sale.guaranteeCard.card.goodsStyleLabel')" class="mt-3">
              <RadioGroupGeneric
                v-model="goodsSpecifyStyle"
                role="radiogroup"
                :aria-label="$t('view.sale.guaranteeCard.card.goodsStyleLabel')"
                :options="goodsStyleOptions"
                optionValue="value"
                inline
              />
            <small class="goods-style-hint d-block mt-1">
                {{ $t('view.sale.guaranteeCard.card.goodsStyleHint') }}
              </small>
            </FormFieldGeneric>
            <FormFieldGeneric
              v-if="isCardMode"
              ref="printerField"
              :label="$t('view.sale.guaranteeCard.card.printerLabel')"
              inputId="guarantee-card-printer"
              :error="printerError"
              class="mt-3"
            >
              <DropdownGeneric
                v-model="printerName"
                inputId="guarantee-card-printer"
                :ariaLabel="$t('view.sale.guaranteeCard.card.printerLabel')"
                :options="printerOptions"
                optionLabel="label"
                optionValue="value"
                :placeholder="
                  printersLoading
                    ? $t('view.sale.guaranteeCard.card.printersLoading')
                    : $t('view.sale.guaranteeCard.card.printerPlaceholder')
                "
              />
            </FormFieldGeneric>
            <div v-if="isCardMode && printerStatus !== 'ok'" class="printer-status mt-2">
              <i class="bi bi-exclamation-triangle printer-status__icon"></i>
              <span class="info-text printer-status__text">
                {{ $t(`view.sale.guaranteeCard.card.printerStatus.${printerStatus}`) }}
              </span>
              <button
                type="button"
                class="btn btn-sm btn-outline-main"
                :title="$t('view.sale.guaranteeCard.card.recheck')"
                :aria-label="$t('view.sale.guaranteeCard.card.recheck')"
                :disabled="printersLoading"
                @click="loadPrinters"
              >
                <i class="bi bi-arrow-clockwise"></i>
              </button>
            </div>
          </div>
        </div>

        <!-- Brand Container -->
        <SectionCardGeneric
          headerStyle="legend"
          accent="main"
          icon="bi-building"
          :title="$t('view.sale.guaranteeCard.brand.title')"
          class="mb-3"
        >
          <RadioGroupGeneric
            :modelValue="brand.mode"
            :options="brandModeOptions"
            optionValue="value"
            optionLabel="label"
            :inline="true"
            :class="brandAutoFilled ? 'mb-1' : 'mb-3'"
            @update:modelValue="onBrandModeChange"
          />
          <div v-if="brandAutoFilled" class="system-filled-note mb-3">
            <i class="bi bi-magic" aria-hidden="true"></i>
            {{ $t('view.sale.guaranteeCard.brand.autoFilledNote') }}
          </div>

          <template v-if="brand.mode === 'customer'">
            <FormFieldGeneric
              ref="brandNameField"
              :label="$t('view.sale.guaranteeCard.brand.companyName')"
              inputId="guarantee-brand-name"
              :required="true"
              :error="brandNameError"
            >
              <InputTextGeneric
                id="guarantee-brand-name"
                :modelValue="brand.name"
                type="text"
                :maxlength="80"
                @update:modelValue="onBrandNameInput"
              />
              <small v-if="brandNameTruncated" class="goods-overflow-warning d-block mt-1" role="status">
                <i class="bi bi-exclamation-triangle-fill goods-overflow-warning__icon"></i>
                {{ $t('view.sale.guaranteeCard.brand.nameTruncated') }}
              </small>
            </FormFieldGeneric>

            <FormFieldGeneric :label="$t('view.sale.guaranteeCard.brand.logo')" class="brand-logo-field">
              <UploadImage
                :modelValue="brand.logoFile"
                :previewUrl="brand.logoDataUrl"
                accept="image/png,image/jpeg"
                :maxSizeMB="5"
                :previewSize="70"
                :compact="true"
                :showClear="true"
                @update:modelValue="onBrandLogoSelected"
                @clear="onBrandLogoClear"
              />
            </FormFieldGeneric>

            <CheckboxGeneric
              v-model="brand.showManufacturer"
              :label="$t('view.sale.guaranteeCard.brand.showManufacturer')"
              class="mt-3"
            />
          </template>
        </SectionCardGeneric>

        <!-- History Container -->
        <SectionCardGeneric
          headerStyle="legend"
          accent="main"
          icon="bi-clock-history"
          :title="`${$t('view.sale.guaranteeCard.historyTitle')} (${history.length})`"
          class="mb-3"
        >
          <div v-if="historyLoading" class="history-loading">{{ $t('common.label.loading') }}</div>
          <div v-else-if="history.length === 0" class="history-empty">
            {{ $t('view.sale.guaranteeCard.historyEmpty') }}
          </div>
          <div v-else class="history-list">
            <div v-for="entry in historyNewestFirst" :key="entry.running" class="print-history-item">
              <div class="print-history-item__copy">
                {{ $t('view.sale.guaranteeCard.historyRound', { round: entry.round }) }}
              </div>
              <div class="print-history-item__date">{{ formatHistoryDate(entry.printedAt) }}</div>
              <div class="print-history-item__by">{{ entry.printedBy }}</div>
              <div class="print-history-item__mode">
                {{ $t(historyModeKey(entry.mode)) }}
                ·
                {{ $t('view.sale.guaranteeCard.historyItems', { count: entry.count }) }}
              </div>
              <div class="print-history-item__stocks">{{ entry.stockNumbers.join(', ') }}</div>
            </div>
          </div>
        </SectionCardGeneric>

        <!-- Settings Container -->
        <div class="filter-container mb-3">
          <div class="p-3">
            <FormFieldGeneric :label="$t('view.sale.guaranteeCard.signerTitle')" inputId="guarantee-signer-title">
              <InputTextGeneric id="guarantee-signer-title" v-model="signerTitle" type="text" />
            </FormFieldGeneric>
          </div>
        </div>

        <!-- Selection Toolbar -->
        <div class="selection-toolbar mb-3">
          <span class="selection-count">
            {{ $t('view.sale.guaranteeCard.selectedCount', { selected: selectedCount, total: cards.length }) }}
          </span>
          <div class="selection-actions">
            <button type="button" class="btn btn-sm btn-outline-main" @click="selectAllCards">
              {{ $t('view.sale.guaranteeCard.selectAll') }}
            </button>
            <button type="button" class="btn btn-sm btn-dark" @click="selectNoneCards">
              {{ $t('view.sale.guaranteeCard.selectNone') }}
            </button>
          </div>
        </div>

        <!-- Card Items -->
        <SectionCardGeneric
          v-for="(card, index) in cards"
          :key="index"
          headerStyle="legend"
          accent="main"
          icon="bi-gem"
          :title="cardTitle(card, index)"
          class="mb-3"
        >
          <CheckboxGeneric
            v-model="card.selected"
            :label="$t('view.sale.guaranteeCard.printThisCard')"
            class="mb-3"
          />
          <p v-if="!card.selected" class="card-locked-note">
            {{ $t('view.sale.guaranteeCard.cardLockedHint') }}
          </p>

          <div
            class="issue-badge mb-3"
            :class="getIssueStat(card.stockNumber).count > 0 ? 'issue-badge--issued' : 'issue-badge--never'"
          >
            <template v-if="getIssueStat(card.stockNumber).count > 0">
              {{ $t('view.sale.guaranteeCard.issuedCount', { count: getIssueStat(card.stockNumber).count }) }}
              <span class="mx-1">·</span>
              {{
                $t('view.sale.guaranteeCard.lastIssued', {
                  date: formatHistoryDate(getIssueStat(card.stockNumber).lastAt),
                  by: getIssueStat(card.stockNumber).lastBy
                })
              }}
            </template>
            <template v-else>{{ $t('view.sale.guaranteeCard.neverIssued') }}</template>
          </div>

          <div class="form-row two-col">
            <FormFieldGeneric :label="$t('view.sale.guaranteeCard.code')">
              <InputTextGeneric v-model="card.code" :disabled="!card.selected" />
            </FormFieldGeneric>
            <FormFieldGeneric :label="$t('view.sale.guaranteeCard.goodsSpecify')">
              <div v-if="card.goodsSpecifyDirty" class="goods-label mb-1">
                <span class="goods-edited-tag">{{ $t('view.sale.guaranteeCard.card.goodsEdited') }}</span>
                <button
                  type="button"
                  class="btn btn-sm btn-outline-main goods-reset-btn"
                  :disabled="!card.selected"
                  :title="$t('view.sale.guaranteeCard.card.goodsReset')"
                  :aria-label="$t('view.sale.guaranteeCard.card.goodsReset')"
                  @click="resetGoodsSpecify(card)"
                >
                  <i class="bi bi-arrow-counterclockwise"></i>
                </button>
              </div>
              <InputTextGeneric
                :modelValue="card.goodsSpecify"
                :disabled="!card.selected"
                @update:modelValue="onGoodsSpecifyInput(card, $event)"
              />
              <small v-if="isCardOverflow(card)" class="goods-overflow-warning d-block mt-1" role="status">
                <i class="bi bi-exclamation-triangle-fill goods-overflow-warning__icon"></i>
                {{ $t('view.sale.guaranteeCard.card.goodsOverflow') }}
              </small>
            </FormFieldGeneric>
            <FormFieldGeneric :label="$t('view.sale.guaranteeCard.goldWeight')">
              <InputTextGeneric v-model="card.goldWeight" :disabled="!card.selected" />
            </FormFieldGeneric>
            <FormFieldGeneric :label="$t('view.sale.guaranteeCard.diamondWeight')">
              <InputTextGeneric v-model="card.diamondWeight" :disabled="!card.selected" />
            </FormFieldGeneric>
            <FormFieldGeneric :label="$t('view.sale.guaranteeCard.diamondQuality')">
              <InputTextGeneric v-model="card.diamondQuality" :disabled="!card.selected" />
            </FormFieldGeneric>
          </div>

          <div class="gem-rows">
            <div v-for="(gem, gemIndex) in card.gemRows" :key="gemIndex" class="gem-row">
              <InputTextGeneric
                v-model="gem.name"
                :placeholder="$t('view.sale.guaranteeCard.gemName')"
                :disabled="!card.selected"
              />
              <InputTextGeneric
                v-model="gem.weight"
                :placeholder="$t('view.sale.guaranteeCard.gemWeight')"
                :disabled="!card.selected"
              />
              <button
                type="button"
                class="btn btn-sm btn-outline-main"
                :disabled="!card.selected"
                :title="$t('view.sale.guaranteeCard.removeGem')"
                @click="removeGemRow(card, gemIndex)"
              >
                <i class="bi bi-trash"></i>
              </button>
            </div>
            <button
              type="button"
              class="btn btn-sm btn-dark mt-2"
              :disabled="!card.selected"
              @click="addGemRow(card)"
            >
              <i class="bi bi-plus-circle mr-1"></i>{{ $t('view.sale.guaranteeCard.addGem') }}
            </button>
          </div>
        </SectionCardGeneric>
      </div>
    </template>

    <template #action>
      <button class="btn btn-main mr-2" type="button" :disabled="selectedCount === 0" @click="onPreview">
        <i class="bi bi-eye mr-1"></i>
        {{ $t('view.sale.guaranteeCard.previewBtn') }}
      </button>

      <button class="btn btn-green mr-2" type="button" :disabled="selectedCount === 0" @click="onDownload">
        <i :class="isCardMode ? 'bi bi-printer mr-1' : 'bi bi-download mr-1'"></i>
        {{
          $t(isCardMode ? 'view.sale.guaranteeCard.card.printBtnCount' : 'view.sale.guaranteeCard.downloadBtnCount', {
            selected: selectedCount,
            total: cards.length
          })
        }}
      </button>

      <button class="btn btn-outline-main" type="button" @click="closeModal">
        <i class="bi bi-x-circle mr-1"></i>
        {{ $t('view.sale.guaranteeCard.cancelBtn') }}
      </button>
    </template>
  </DrawerGeneric>
</template>

<script>
import dayjs from 'dayjs'
import { warning } from '@/services/alert/sweetAlerts.js'
import { useInvoiceApiStore } from '@/stores/modules/api/sale/invoice-store.js'
import { useCertificateApiStore } from '@/stores/modules/api/sale/certificate-store.js'
import { getAzureBlobAsBase64 } from '@/config/azure-storage-config.js'
import DrawerGeneric from '@/components/generic/DrawerGeneric.vue'
import SectionCardGeneric from '@/components/generic/SectionCardGeneric.vue'
import FormFieldGeneric from '@/components/generic/FormFieldGeneric.vue'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import CheckboxGeneric from '@/components/prime-vue/CheckboxGeneric.vue'
import RadioGroupGeneric from '@/components/prime-vue/RadioGroupGeneric.vue'
import DropdownGeneric from '@/components/prime-vue/DropdownGeneric.vue'
import UploadImage from '@/components/prime-vue/UploadImage.vue'
import { fetchPrinterList } from '@/services/api/printer-config-service.js'
import {
  GUARANTEE_OUTPUT_MODES,
  getCardPrinterName,
  setCardPrinterName,
  getGuaranteeOutputMode,
  setGuaranteeOutputMode,
  getGoodsSpecifyStyle,
  setGoodsSpecifyStyle
} from '@/services/api/card-printer-config.js'
import { useMasterApiStore } from '@/stores/modules/api/master-store.js'
import { expandGoodsSpecify } from '@/services/helper/pdf/guarantee-card/goods-specify-expand.js'
import { isGuaranteeCardOverflow, isCompanyNameTruncated } from '@/services/helper/pdf/guarantee-card/guarantee-card-pdf-builder.js'
import {
  buildGuaranteeCardsFromItems,
  parseGuaranteeLogs,
  buildCardIssueStats
} from '@/services/helper/pdf/guarantee-card/guarantee-card-data.js'
import { isWalkInCustomer } from '@/services/helper/pdf/certificate/certificate-data.js'

export default {
  name: 'GuaranteeCardPrintModal',

  components: {
    DrawerGeneric,
    SectionCardGeneric,
    FormFieldGeneric,
    InputTextGeneric,
    CheckboxGeneric,
    RadioGroupGeneric,
    DropdownGeneric,
    UploadImage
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
    invoiceItems: {
      type: Array,
      default: () => []
    },
    defaultSignerTitle: {
      type: String,
      default: 'General Manager'
    },
    historyVersion: {
      type: Number,
      default: 0
    }
  },

  emits: ['close-modal', 'preview-print', 'confirm-print'],

  data() {
    return {
      invoiceStore: useInvoiceApiStore(),
      masterStore: useMasterApiStore(),
      certificateStore: useCertificateApiStore(),
      brand: this.createDefaultBrand(),
      mastersRequestId: 0,
      gemMaster: [],
      goldMaster: [],
      goodsSpecifyStyle: getGoodsSpecifyStyle(),
      cards: [],
      signerTitle: this.defaultSignerTitle,
      history: [],
      historyLoading: false,
      outputMode: getGuaranteeOutputMode(),
      printerName: getCardPrinterName(),
      printerList: [],
      printerStatus: 'ok',
      printersLoading: false,
      printerError: '',
      brandNameError: '',
      brandAutoFilled: false
    }
  },

  computed: {
    isCardMode() {
      return this.outputMode === GUARANTEE_OUTPUT_MODES.CARD
    },

    isCardPdfMode() {
      return this.outputMode === GUARANTEE_OUTPUT_MODES.CARD_PDF
    },

    pdfHintKeys() {
      return ['pdfHintPrinter', 'pdfHintPaper', 'pdfHintScale', 'pdfHintOrientation']
    },

    brandNameTruncated() {
      return isCompanyNameTruncated(this.brand)
    },

    isWalkIn() {
      return isWalkInCustomer(this.invoiceData?.customerCode)
    },

    brandModeOptions() {
      return [
        { value: 'dk', label: this.$t('view.sale.guaranteeCard.brand.modeDk') },
        { value: 'customer', label: this.$t('view.sale.guaranteeCard.brand.modeCustomer') },
        { value: 'report', label: this.$t('view.sale.guaranteeCard.brand.modeReport') }
      ]
    },

    outputOptions() {
      return [
        { value: GUARANTEE_OUTPUT_MODES.CARD, label: this.$t('view.sale.guaranteeCard.card.outputCard') },
        { value: GUARANTEE_OUTPUT_MODES.CARD_PDF, label: this.$t('view.sale.guaranteeCard.card.outputCardPdf') }
      ]
    },

    goodsStyleOptions() {
      return [
        { value: 'short', label: this.$t('view.sale.guaranteeCard.card.goodsStyleShort') },
        { value: 'withGems', label: this.$t('view.sale.guaranteeCard.card.goodsStyleWithGems') },
        { value: 'raw', label: this.$t('view.sale.guaranteeCard.card.goodsStyleRaw') }
      ]
    },
    printerOptions() {
      return this.printerList.map((p) => ({ label: p.label, value: p.name }))
    },

    selectedCount() {
      return this.cards.filter((c) => c.selected === true).length
    },

    historyNewestFirst() {
      return [...this.history].reverse()
    },

    issueStats() {
      return buildCardIssueStats(this.cards, this.history)
    }
  },

  watch: {
    isShowModal: {
      handler(newVal) {
        if (!newVal) {
          this.mastersRequestId += 1
          return
        }
        this.goodsSpecifyStyle = getGoodsSpecifyStyle()
        this.mastersRequestId += 1
        const requestId = this.mastersRequestId
        this.gemMaster = []
        this.goldMaster = []
        this.cards = buildGuaranteeCardsFromItems(this.invoiceItems, { style: this.goodsSpecifyStyle })
        this.loadMasters().then((masters) => {
          if (requestId !== this.mastersRequestId || !this.isShowModal) return
          this.gemMaster = masters.gems
          this.goldMaster = masters.golds
          this.reexpandCards()
        })
        this.signerTitle = this.defaultSignerTitle
        this.outputMode = getGuaranteeOutputMode()
        this.printerName = getCardPrinterName()
        this.brand = this.createDefaultBrand()
        this.brandNameError = ''
        this.brandAutoFilled = false
        this.loadBrandDefaults(requestId)
        this.loadHistory()
        if (this.isCardMode) this.loadPrinters()
      },
      immediate: true
    },

    goodsSpecifyStyle(style) {
      setGoodsSpecifyStyle(style)
      this.reexpandCards()
    },
    outputMode(mode) {
      setGuaranteeOutputMode(mode)
      if (mode === GUARANTEE_OUTPUT_MODES.CARD && this.printerList.length === 0) this.loadPrinters()
    },

    printerName(name) {
      setCardPrinterName(name)
      if (name) this.printerError = ''
    },

    historyVersion() {
      if (this.isShowModal) {
        this.loadHistory()
      }
    }
  },

  methods: {
    closeModal() {
      this.$emit('close-modal')
    },

    createDefaultBrand() {
      return {
        mode: 'dk',
        name: '',
        logoPath: null,
        logoFile: null,
        logoDataUrl: null,
        showManufacturer: true
      }
    },

    historyModeKey(mode) {
      if (mode === GUARANTEE_OUTPUT_MODES.CARD) return 'view.sale.guaranteeCard.card.historyModeCard'
      if (mode === GUARANTEE_OUTPUT_MODES.CARD_PDF) return 'view.sale.guaranteeCard.card.historyModeCardPdf'
      return 'view.sale.guaranteeCard.card.historyModeA4'
    },

    // ลูกค้ามีตราสินค้าที่บันทึกไว้ → default เป็นโหมด customer · WALKIN ข้ามการเรียก API (รหัสใช้ร่วมกันหลายคน)
    async loadBrandDefaults(requestId) {
      const customerCode = this.invoiceData?.customerCode
      if (!customerCode || this.isWalkIn) return

      let res = null
      try {
        res = await this.certificateStore.fetchCustomerBrand({ customerCode }, { skipError: true, skipLoading: true })
      } catch {
        return
      }
      if (requestId !== this.mastersRequestId || !this.isShowModal || !res?.brandName) return
      // ผู้ใช้แก้ตราสินค้าไปก่อนผลโหลดมาถึง → ไม่เขียนทับ
      if (this.brand.mode !== 'dk' || this.brand.name) return

      this.brand.mode = 'customer'
      this.brand.name = res.brandName
      this.brand.logoPath = res.logoPath || null
      this.brand.showManufacturer = true
      this.brandAutoFilled = true
      const logoPath = this.brand.logoPath
      if (logoPath) {
        const logoDataUrl = await getAzureBlobAsBase64(logoPath, 'certificate')
        // ผู้ใช้อัปโหลด/ล้างโลโก้ระหว่างรอ blob → ไม่เขียนทับ
        if (requestId === this.mastersRequestId && this.brand.logoPath === logoPath && !this.brand.logoFile) {
          this.brand.logoDataUrl = logoDataUrl
        }
      }
    },

    fileToDataUrl(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
    },

    onBrandModeChange(mode) {
      this.brand.mode = mode
      this.brandAutoFilled = false
      this.brandNameError = ''
    },

    onBrandNameInput(value) {
      this.brand.name = value
      this.brandAutoFilled = false
      if (String(value || '').trim()) this.brandNameError = ''
    },

    async onBrandLogoSelected(file) {
      this.brandAutoFilled = false
      this.brand.logoFile = file
      this.brand.logoPath = null
      this.brand.logoDataUrl = file ? await this.fileToDataUrl(file) : null
    },

    onBrandLogoClear() {
      this.brandAutoFilled = false
      this.brand.logoFile = null
      this.brand.logoDataUrl = null
      this.brand.logoPath = null
    },

    validateBrand() {
      if (this.brand.mode === 'customer' && !this.brand.name.trim()) {
        this.brandNameError = this.$t('view.sale.guaranteeCard.brand.validation.nameRequired')
        this.$nextTick(() => {
          this.$refs.brandNameField?.$el?.querySelector('input')?.focus()
        })
        warning(this.$t('view.sale.guaranteeCard.brand.validation.nameRequired'), this.$t('common.label.incompleteData'))
        return false
      }
      return true
    },

    async loadMasters() {
      let gems = []
      let golds = []
      try {
        gems = await this.masterStore.fetchGem()
      } catch {
        gems = []
      }
      try {
        golds = await this.masterStore.fetchGold()
      } catch {
        golds = []
      }
      return { gems: Array.isArray(gems) ? gems : [], golds: Array.isArray(golds) ? golds : [] }
    },
    reexpandCards() {
      this.cards.forEach((card) => {
        if (card.goodsSpecifyDirty) return
        card.goodsSpecify = expandGoodsSpecify(card.goodsSpecifyRaw, {
          style: this.goodsSpecifyStyle,
          gems: this.gemMaster,
          golds: this.goldMaster
        })
      })
    },
    onGoodsSpecifyInput(card, value) {
      card.goodsSpecify = value
      card.goodsSpecifyDirty = true
    },
    resetGoodsSpecify(card) {
      card.goodsSpecify = expandGoodsSpecify(card.goodsSpecifyRaw, {
        style: this.goodsSpecifyStyle,
        gems: this.gemMaster,
        golds: this.goldMaster
      })
      card.goodsSpecifyDirty = false
    },
    isCardOverflow(card) {
      return isGuaranteeCardOverflow(card)
    },
    async loadHistory() {
      if (!this.invoiceData || !this.invoiceData.invoiceNumber) {
        this.history = []
        return
      }

      this.historyLoading = true
      try {
        const res = await this.invoiceStore.fetchPrintLogList({
          invoiceNumber: this.invoiceData.invoiceNumber
        })
        this.history = parseGuaranteeLogs(res?.data || [])
      } catch {
        this.history = []
      } finally {
        this.historyLoading = false
      }
    },

    async loadPrinters() {
      this.printersLoading = true
      const result = await fetchPrinterList()
      this.printersLoading = false
      this.printerList = result.printers
      this.printerStatus = result.status
      if (!this.printerName && result.printers.length === 1) {
        this.printerName = result.printers[0].name
      }
    },

    formatHistoryDate(date) {
      if (!date) return '-'
      return dayjs(date).format('DD/MM/YYYY HH:mm')
    },

    getIssueStat(stockNumber) {
      return this.issueStats[stockNumber] || { count: 0, lastAt: null, lastBy: '' }
    },

    // ล็อตเงิน qty > 1 → หลายการ์ดใช้เลขเดียวกัน ใส่ "สำเนาที่ x/N" กันสับสนว่าเป็นการ์ดใบเดียวกัน
    cardTitle(card, index) {
      const sameStockCards = this.cards.filter((c) => c.stockNumber === card.stockNumber)
      const base = `#${index + 1} ${card.stockNumber} · ${card.productNumber}`
      if (sameStockCards.length <= 1) return base
      const copyIndex = sameStockCards.indexOf(card) + 1
      return `${base} · ${this.$t('view.sale.guaranteeCard.copiesPerItem', { index: copyIndex, total: sameStockCards.length })}`
    },

    selectAllCards() {
      this.cards.forEach((c) => {
        c.selected = true
      })
    },

    selectNoneCards() {
      this.cards.forEach((c) => {
        c.selected = false
      })
    },

    addGemRow(card) {
      card.gemRows.push({ name: '', weight: '' })
    },

    removeGemRow(card, gemIndex) {
      card.gemRows.splice(gemIndex, 1)
    },

    buildPayload() {
      const selectedCards = this.cards.filter((c) => c.selected === true)
      const isReportBrand = this.brand.mode === 'report'
      return {
        cards: JSON.parse(JSON.stringify(selectedCards)),
        signerTitle: this.signerTitle.trim() || 'General Manager',
        mode: this.outputMode,
        printerName: this.isCardMode ? this.printerName : '',
        brand: {
          mode: this.brand.mode,
          name: isReportBrand ? '' : this.brand.name.trim(),
          logoPath: isReportBrand ? null : this.brand.logoPath,
          logoDataUrl: isReportBrand ? null : this.brand.logoDataUrl,
          showManufacturer: isReportBrand ? false : this.brand.showManufacturer
        }
      }
    },

    validateSelection() {
      const hasSelected = this.cards.some((c) => c.selected === true)
      if (!hasSelected) {
        warning(
          this.$t('view.sale.guaranteeCard.validation.noItemSelected'),
          this.$t('common.label.incompleteData')
        )
        return false
      }
      return true
    },

    onPreview() {
      if (!this.validateSelection()) return
      if (!this.validateBrand()) return
      this.$emit('preview-print', this.buildPayload())
    },

    validatePrinter() {
      if (!this.isCardMode || this.printerName) return true
      this.printerError = this.$t('view.sale.guaranteeCard.card.notReady.noPrinter')
      this.$nextTick(() => {
        const root = this.$refs.printerField?.$el
        root?.querySelector('[role="combobox"], input')?.focus()
      })
      return false
    },

    onDownload() {
      if (!this.validateSelection()) return
      if (!this.validateBrand()) return
      if (!this.validatePrinter()) return
      this.$emit('confirm-print', this.buildPayload())
      // โหมดบัตร: หน้ารายการเป็นคนปิด drawer เมื่อ bridge/เครื่องพิมพ์พร้อมแล้ว — ไม่ให้ผู้ใช้เสียข้อมูลที่แก้ไว้เมื่อเช็กไม่ผ่าน
      if (!this.isCardMode) this.closeModal()
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';
@import '@/assets/scss/mixin.scss';

.guarantee-card-print-container {
  // Component-specific styles only
}

.drawer-print-title {
  font-size: var(--fs-lg);
  font-weight: 700;
  color: #ffffff;
}

.info-icon {
  font-size: var(--fs-lg);
}

.info-text {
  font-size: var(--fs-sm);
  color: #6c757d;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--sp-md);
}

.info-label-sm {
  font-size: 0.7rem;
  color: #6c757d;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.3px;
  display: block;
  margin-bottom: var(--sp-xs);
}

.info-value-sm {
  font-size: var(--fs-sm);
  color: var(--base-font-color);
  font-weight: 600;
}

.form-row {
  margin-bottom: var(--sp-lg);

  &.two-col {
    @include form-row-grid(2);
  }
}

.gem-rows {
  margin-top: var(--sp-md);
}

.gem-row {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: var(--sp-sm);
  align-items: center;
  margin-bottom: var(--sp-sm);
}

// ป้าย "ระบบเติมให้" ตาม design-system #18 (System-filled Value) — ข้อความล้วน ไม่มีพื้นหลัง/กรอบ
.system-filled-note {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-xs);
  font-size: var(--fs-base);
  color: var(--base-sub-color);
}

// UploadImage.vue มี global CSS ที่จัดปุ่มอัปโหลดกลางกล่อง — บังคับชิดซ้ายเฉพาะใน scope นี้ (เหมือน certificate-print-modal)
.brand-logo-field {
  :deep(.upload-container.compact) {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }

  :deep(.upload-preview.compact-container) {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-items: start;
    place-items: start;
  }

  :deep(.compact-actions) {
    display: flex;
    align-items: center;
    justify-content: flex-start;
  }
}

// History section — reuse the visual style of .print-history-item from invoice-confirm-print-modal.vue
.history-loading,
.history-empty {
  padding: var(--sp-lg) var(--sp-md);
  text-align: center;
  color: #6c757d;
  font-size: var(--fs-sm);
}

.history-list {
  max-height: 240px;
  overflow-y: auto;
}

.print-history-item {
  padding: var(--sp-sm) var(--sp-md);
  border-bottom: 1px solid var(--color-border);
  font-size: var(--fs-sm);

  &:last-child {
    border-bottom: none;
  }

  &__copy {
    font-weight: 700;
    color: var(--base-font-color);
    display: inline;
  }

  &__date {
    display: inline;
    margin-left: var(--sp-xs);
    font-size: 11px;
    color: #6c757d;
  }

  &__by {
    font-size: 11px;
    color: var(--base-green);
    margin-top: 1px;
  }

  &__mode {
    font-size: var(--fs-sm);
    color: #6c757d;
    margin-top: 2px;
  }

  &__stocks {
    font-size: 11px;
    color: #6c757d;
    margin-top: 2px;
    word-break: break-word;
  }
}

.goods-style-hint {
  color: var(--base-font-color);
  opacity: 0.75;
}

.goods-label {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-sm);
}

.goods-edited-tag {
  padding: 0 var(--sp-sm);
  border-radius: var(--radius-sm);
  background: var(--status-open-bg);
  color: var(--base-font-color);
  font-size: var(--fs-xs);
}

.goods-reset-btn {
  padding: 0 var(--sp-sm);
}

.goods-overflow-warning {
  padding: var(--sp-xs) var(--sp-sm);
  border-radius: var(--radius-sm);
  background: var(--status-open-bg);
  color: var(--base-font-color);

  &__icon {
    color: var(--base-warning);
    margin-right: var(--sp-xs);
  }
}

.printer-status {
  display: flex;
  align-items: center;
  gap: var(--sp-sm);

  &__icon {
    color: var(--base-red);
  }

  &__text {
    flex: 1;
    margin: 0;
  }
}

.selection-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-sm);
  padding: var(--sp-sm) var(--sp-md);
  background: var(--color-highlight-bg);
  border-radius: var(--radius-sm);
}

.selection-count {
  font-size: var(--fs-sm);
  font-weight: 600;
  color: var(--base-font-color);
}

.selection-actions {
  display: flex;
  gap: var(--sp-sm);
}

.issue-badge {
  display: inline-block;
  padding: var(--sp-xs) var(--sp-sm);
  border-radius: var(--radius-sm);
  font-size: 11px;
  font-weight: 600;

  &--issued {
    background: var(--color-green-bg);
    color: var(--base-green);
  }

  &--never {
    background: var(--color-highlight-bg);
    color: #6c757d;
  }
}

.card-locked-note {
  margin: 0 0 var(--sp-md);
  font-size: var(--fs-base);
  color: var(--base-sub-color);
}
</style>
