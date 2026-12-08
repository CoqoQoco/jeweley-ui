<template>
  <div class="app-container">
    <searchView @search="onSearch" @clear="onClear" />

    <BarcodeNoDashNotice class="no-dash-notice" />

    <div v-if="notFound.length" class="not-found-box">
      <i class="bi bi-exclamation-triangle mr-1"></i>
      <span class="not-found-title">{{ $t('view.stock.printBarcode.notFoundTitle', { count: notFound.length }) }}</span>
      <div class="not-found-codes">{{ notFound.join(', ') }}</div>
    </div>

    <dataTable
      :rows="rows"
      :showLabelPrice="isFullPriceMode && !hidePrice"
      :labelCurrency="labelCurrency"
      :labelRate="labelRate"
      :selection="selection"
      @update:selection="selection = $event"
      @change-copies="onChangeCopies"
      @commit-copies="onCommitCopies"
      @change-label-price="onChangeLabelPrice"
      @reset-label-price="onResetLabelPrice"
    />

    <printPanel
      v-model:barcodeType="barcodeType"
      v-model:remarkSymbol="remarkSymbol"
      v-model:hidePrice="hidePrice"
      v-model:hideMold="hideMold"
      :labelPriceMode="labelPriceMode"
      :labelCurrency="labelCurrency"
      :labelRate="labelRate"
      :labelPriceBlockReason="labelPriceBlockReason"
      @update:labelPriceMode="onLabelPriceModeChange"
      @update:labelCurrency="onLabelCurrencyChange"
      @update:labelRate="onLabelRateChange"
      :goldPrice="goldPrice"
      @update:goldPrice="onGoldPriceChange"
      :abbreviateGems="abbreviateGems"
      @update:abbreviateGems="onAbbreviateGemsChange"
      v-model:printUnitNo="printUnitNo"
      :selectedCount="selectedRows.length"
      :totalCount="rows.length"
      :labelCount="selectedSummary.labels"
      :isPrinting="isPrinting"
      :progress="progress"
      :failedCount="failedEntries.length"
      :statusMessage="statusMessage"
      @print="onPrint"
      @retry="onRetryFailed"
    />
  </div>
</template>

<script>
import { usrStockProductApiStore } from '@/stores/modules/api/stock/product-api.js'
import { useStockRfidApiStore } from '@/stores/modules/api/stock/rfid-api.js'
import { useMasterApiStore } from '@/stores/modules/api/master-store.js'
import { zebraPrinterApi } from '@/stores/modules/api/printer/zebra-store.js'
import { warning, error } from '@/services/alert/sweetAlerts.js'
import { confirmThenSubmit } from '@/composables/useConfirmSubmit.js'
import { buildBarcodeModel } from '@/services/helper/barcode/barcode-model.js'
import { resolveLabelCode, buildGemLabelMeta, REMARK_SYMBOL_NONE } from '@/services/helper/barcode/barcode-zpl.js'
import { resolvePieceGoldStamp, resolveBatchReference, formatStampDisplay, isPriceOutOfRange, MIN_PRICE_PER_GRAM, MAX_PRICE_PER_GRAM } from '@/services/helper/barcode/gold-stamp.js'
import {
  MAX_COPIES_PER_ROW,
  MAX_LABELS_PER_RUN,
  MAX_LIST_ROWS,
  buildRowKey,
  buildUnitMarks,
  expandFormByUnitMarks,
  escapeHtml,
  formatCodeListForDialog,
  isCostLabelType,
  mergeRowsByKey,
  normalizeCopies,
  parseCodeList,
  pickAutoSelection,
  pickExactMatches,
  resolveLabelPrice,
  runWithConcurrency,
  sumCostLines,
  summarizeSelection
} from '@/services/helper/barcode/print-batch.js'
import { shouldShowWoExactHint } from '@/services/helper/stock/stock-search.js'
import { getPieceQty } from '@/services/utils/stock-piece-qty.js'
import {
  getBarcodeProfile,
  PRINTER_PROFILES,
  getAbbreviateGems,
  setAbbreviateGems,
  getBarcodeGoldPrice,
  setBarcodeGoldPrice,
  getBarcodeLabelPriceMode,
  setBarcodeLabelPriceMode,
  getBarcodeLabelCurrency,
  setBarcodeLabelCurrency,
  getBarcodeLabelRate,
  setBarcodeLabelRate
} from '@/services/api/barcode-printer-config.js'
import { buildPublicUrl } from '@/config/public-site-config.js'

import BarcodeNoDashNotice from '@/components/custom/barcode-no-dash-notice.vue'

import searchView from './components/search-view.vue'
import {
  LABEL_PRICE_MODES,
  LABEL_CURRENCIES,
  pickLabelPrice,
  isUsableLabelPrice,
  isValidLabelRate,
  formatLabelPriceText
} from '@/services/helper/barcode/label-price.js'
import dataTable from './components/data-table-view.vue'
import printPanel from './components/print-panel.vue'

const LOOKUP_CONCURRENCY = 5
const COST_CONCURRENCY = 5
const LINK_CONCURRENCY = 3
const UNIT_CONCURRENCY = 5

export default {
  name: 'StockProductPrintBarcode',

  components: { BarcodeNoDashNotice, searchView, dataTable, printPanel },

  setup() {
    const productStore = usrStockProductApiStore()
    const zebraPrinter = zebraPrinterApi()
    const rfidStore = useStockRfidApiStore()
    const masterStore = useMasterApiStore()
    return { productStore, zebraPrinter, rfidStore, masterStore }
  },

  data() {
    return {
      rows: [],
      selection: [],
      notFound: [],
      barcodeType: 'original',
      remarkSymbol: REMARK_SYMBOL_NONE,
      hidePrice: false,
      hideMold: false,
      goldPrice: getBarcodeGoldPrice(),
      labelPriceMode: getBarcodeLabelPriceMode(),
      labelCurrency: getBarcodeLabelCurrency(),
      labelRate: getBarcodeLabelRate(),
      abbreviateGems: getAbbreviateGems(),
      printUnitNo: false,
      isPrinting: false,
      progress: { done: 0, total: 0 },
      failedEntries: [],
      statusMessage: ''
    }
  },

  computed: {
    selectedRows() {
      const keys = new Set(this.selection.map((row) => row.rowKey))
      return this.rows.filter((row) => keys.has(row.rowKey))
    },

    selectedSummary() {
      return summarizeSelection(this.selectedRows)
    },

    isFullPriceMode() {
      return this.barcodeType === 'small-50x14' && this.labelPriceMode === LABEL_PRICE_MODES.FULL
    },

    // เหตุที่ยังพิมพ์ราคาเต็มไม่ได้ (ว่าง = พร้อม) · hidePrice = ไม่พิมพ์ราคา จึงไม่บล็อก
    labelPriceBlockReason() {
      if (!this.isFullPriceMode || this.hidePrice || this.selectedRows.length === 0) return ''
      if (this.labelCurrency === LABEL_CURRENCIES.USD && !isValidLabelRate(this.labelRate)) {
        return this.$t('view.stock.printBarcode.labelPriceMissingRate')
      }
      const missing = this.selectedRows.filter((row) => !isUsableLabelPrice(this.resolveRowLabelPrice(row))).length
      return missing > 0 ? this.$t('view.stock.printBarcode.labelPriceMissingCount', { count: missing }) : ''
    },

    // เลขลำดับชิ้น (3/6) พิมพ์ได้เฉพาะแท็บ original ของ GT800
    useUnitMarks() {
      return this.printUnitNo && this.barcodeType === 'original' && getBarcodeProfile() !== PRINTER_PROFILES.LEGACY
    }
  },

  methods: {
    onGoldPriceChange(value) {
      this.goldPrice = value
      setBarcodeGoldPrice(value)
    },

    onLabelPriceModeChange(value) {
      this.labelPriceMode = value
      setBarcodeLabelPriceMode(value)
    },

    onLabelCurrencyChange(value) {
      this.labelCurrency = value
      setBarcodeLabelCurrency(value)
      this.rows.forEach((row) => {
        row.labelPriceOverride = null
      })
    },

    onLabelRateChange(value) {
      this.labelRate = value
      setBarcodeLabelRate(value)
    },

    resolveRowLabelPrice(row) {
      return pickLabelPrice(row.productPrice, this.labelCurrency, this.labelRate, row.labelPriceOverride)
    },

    onChangeLabelPrice({ rowKey, value }) {
      const row = this.rows.find((item) => item.rowKey === rowKey)
      if (row) row.labelPriceOverride = value
    },

    onResetLabelPrice(rowKey) {
      const row = this.rows.find((item) => item.rowKey === rowKey)
      if (row) row.labelPriceOverride = null
    },

    onAbbreviateGemsChange(value) {
      this.abbreviateGems = value
      setAbbreviateGems(value)
    },

    // ---------------- search
    decorateRow(row) {
      return {
        ...row,
        rowKey: buildRowKey(row),
        labelCode: resolveLabelCode(row),
        printCount: normalizeCopies(Math.floor(getPieceQty(row)), MAX_COPIES_PER_ROW),
        labelPriceOverride: null
      }
    },

    resetResult() {
      this.rows = []
      this.selection = []
      this.notFound = []
      this.failedEntries = []
      this.statusMessage = ''
    },

    async onSearch(form) {
      this.resetResult()

      if (form.mode === 'scan') {
        await this.searchByCodes(form)
      } else {
        await this.searchByFilter(form)
      }

      this.selection = pickAutoSelection(this.rows)
    },

    async searchByFilter(form) {
      const formValue = {
        pieceStatus: form.pieceStatus || 'IN_STOCK',
        woText: form.woText || undefined,
        woTextExact: form.woTextExact,
        productNumber: form.productNumber || undefined,
        mold: form.mold || undefined,
        locationCodes: form.locationCodes
      }

      const res = await this.productStore.fetchDataSearch({
        take: MAX_LIST_ROWS,
        skip: 0,
        sort: [],
        formValue
      })

      this.rows = (res?.data || []).map(this.decorateRow)

      if (shouldShowWoExactHint(form, res)) {
        warning(this.$t('view.stock.printBarcode.woNotFoundHint'), this.$t('alert.alertTitle.warning'))
      }

      if ((res?.total || 0) > MAX_LIST_ROWS) {
        warning(
          this.$t('view.stock.printBarcode.overLimit', { total: res.total, max: MAX_LIST_ROWS }),
          this.$t('alert.alertTitle.warning')
        )
      }
    },

    async searchByCodes(form) {
      const { codes, total, truncated } = parseCodeList(form.codesText)

      if (truncated) {
        warning(
          this.$t('view.stock.printBarcode.scanCapWarning', { max: codes.length, total }),
          this.$t('alert.alertTitle.warning')
        )
      }

      const results = await runWithConcurrency(codes, LOOKUP_CONCURRENCY, (code) =>
        this.lookupCode(code, form.pieceStatus || 'IN_STOCK')
      )

      const missing = []
      let merged = []
      results.forEach((result, index) => {
        const found = result.status === 'fulfilled' ? result.value : []
        if (found.length === 0) {
          missing.push(codes[index])
          return
        }
        merged = mergeRowsByKey(merged, found)
      })

      this.rows = merged
      this.notFound = missing
    },

    // รหัสบนป้ายคือเลขผลิตเก่า → ค้นเลขเก่าก่อน ไม่เจอค่อยค้นเลขใหม่ — API ค้นแบบ Contains จึงต้องคัดแถวที่ตรงเป๊ะ
    async lookupCode(code, pieceStatus) {
      for (const field of ['stockNumberOrigin', 'stockNumber']) {
        const res = await this.productStore.fetchDataSearch({
          take: 20,
          skip: 0,
          sort: [],
          formValue: { [field]: code, pieceStatus: pieceStatus || undefined },
          skipLoading: true
        })
        const matches = pickExactMatches(res?.data, code, field)
        if (matches.length > 0) return matches.map(this.decorateRow)
      }
      return []
    },

    onClear() {
      this.resetResult()
    },

    // ---------------- copies
    onChangeCopies({ rowKey, value }) {
      const row = this.rows.find((item) => item.rowKey === rowKey)
      if (row) row.printCount = value
    },

    onCommitCopies(rowKey) {
      const row = this.rows.find((item) => item.rowKey === rowKey)
      if (row) row.printCount = normalizeCopies(row.printCount, MAX_COPIES_PER_ROW)
    },

    // ---------------- print
    onPrint() {
      const rows = this.selectedRows
      if (rows.length === 0) {
        warning(this.$t('view.stock.printBarcode.noSelection'), this.$t('alert.alertTitle.warning'))
        return
      }

      if (this.selectedSummary.labels > MAX_LABELS_PER_RUN) {
        warning(
          this.$t('view.stock.printBarcode.labelLimit', {
            max: MAX_LABELS_PER_RUN,
            labels: this.selectedSummary.labels
          }),
          this.$t('alert.alertTitle.warning')
        )
        return
      }

      this.prepareAndConfirm(rows)
    },

    buildBaseForm(row) {
      const showRemark = this.barcodeType === 'original' && getBarcodeProfile() !== PRINTER_PROFILES.LEGACY
      return {
        ...buildBarcodeModel(row),
        price: null,
        originPrice: null,
        tagPriceMultiplier: Number(row.tagPriceMultiplier) || 1,
        barcodeType: this.barcodeType,
        hidePrice: this.hidePrice,
        hideMold: this.hideMold,
        ...(this.isFullPriceMode
          ? { labelPriceText: formatLabelPriceText(this.resolveRowLabelPrice(row), this.labelCurrency) }
          : {}),
        abbreviateGems: this.abbreviateGems,
        remarkSymbol: showRemark ? this.remarkSymbol : '',
        print: normalizeCopies(row.printCount, MAX_COPIES_PER_ROW)
      }
    },

    async attachCost(entries) {
      const results = await runWithConcurrency(entries, COST_CONCURRENCY, (entry) =>
        this.productStore.fetchGetStockCostDetail(entry.row.stockNumber, { skipLoading: true })
      )

      const included = []
      const skipped = []
      entries.forEach((entry, index) => {
        const result = results[index]
        const cost = result.status === 'fulfilled' ? sumCostLines(result.value) : { hasCost: false }
        if (!cost.hasCost) {
          skipped.push(entry)
          return
        }
        entry.form.originPrice = cost.originPrice
        entry.form.price = resolveLabelPrice(
          this.barcodeType,
          cost,
          entry.form.tagPriceMultiplier
        )
        included.push(entry)
      })
      return { included, skipped, skippedKey: 'skippedNoCost' }
    },

    // skipError:true ยังปฏิเสธ promise (axios-helper.js แค่ไม่โชว์ alert) — runWithConcurrency เก็บเป็น rejected ให้แล้ว
    async attachPublicLink(entries) {
      const results = await runWithConcurrency(entries, LINK_CONCURRENCY, (entry) =>
        this.productStore.fetchPublicLink(entry.row.stockNumber, { skipLoading: true, skipError: true })
      )

      const included = []
      const skipped = []
      entries.forEach((entry, index) => {
        const result = results[index]
        const path = result.status === 'fulfilled' ? result.value?.path : ''
        if (!path) {
          skipped.push(entry)
          return
        }
        entry.form.publicUrl = buildPublicUrl(path)
        included.push(entry)
      })
      return { included, skipped, skippedKey: 'skippedNoLink' }
    },

    // ลำดับ/รหัสย่อพลอยบนป้าย 80×14 มาจาก master gem (labelCode/labelSort) — API เก่าไม่ส่งมา ตัวสร้าง ZPL ใช้ลำดับสำรองเอง
    async attachGemLabelMeta(entries) {
      await this.masterStore.fetchGem()
      const gemLabelMeta = buildGemLabelMeta(this.masterStore.gem)
      entries.forEach((entry) => {
        entry.form.gemLabelMeta = gemLabelMeta
      })
    },

    // ดึงชิ้นของล็อต (GetByStock) แล้วแตก form เป็น 1 ใบต่อชิ้น พร้อมเลขชิ้น — ดึงไม่ได้/ชิ้นไม่พอ ใบนั้นพิมพ์ไม่มีเลขชิ้น
    async attachUnitMarks(entries) {
      const results = await runWithConcurrency(entries, UNIT_CONCURRENCY, (entry) =>
        this.rfidStore.fetchByStock(
          { stockNumber: entry.row.stockNumber, productCode: entry.row.productCode },
          { skipLoading: true }
        )
      )

      let unmarked = 0
      const expanded = []
      entries.forEach((entry, index) => {
        const result = results[index]
        const res = result.status === 'fulfilled' ? result.value : null
        const marks = buildUnitMarks(res?.units, res?.lotQty, entry.form.print)
        const split = expandFormByUnitMarks(entry.form, marks)
        unmarked += split.unmarked
        split.forms.forEach((form) => expanded.push({ row: entry.row, form }))
      })
      return { entries: expanded, unmarked }
    },

    async prepareAndConfirm(rows) {
      this.statusMessage = ''
      this.failedEntries = []
      this.progress = { done: 0, total: 0 }
      this.isPrinting = true

      const entries = rows.map((row) => ({ row, form: this.buildBaseForm(row) }))

      if (this.barcodeType === 'small-50x14') {
        await this.attachGemLabelMeta(entries)
      }

      let prepared = { included: entries, skipped: [], skippedKey: '' }
      if (isCostLabelType(this.barcodeType) && !this.hidePrice) {
        prepared = await this.attachCost(entries)
      } else if (this.barcodeType === 'original-qr') {
        prepared = await this.attachPublicLink(entries)
      }

      let unmarkedLabels = 0
      if (this.useUnitMarks && prepared.included.length > 0) {
        const marked = await this.attachUnitMarks(prepared.included)
        prepared = { ...prepared, included: marked.entries }
        unmarkedLabels = marked.unmarked
      }

      this.isPrinting = false

      if (prepared.included.length === 0) {
        warning(this.$t('view.stock.printBarcode.nothingToPrint'), this.$t('alert.alertTitle.warning'))
        return
      }

      if (this.barcodeType === 'small-50x14') this.applyGoldStamps(prepared.included, this.goldPrice)

      if (this.barcodeType === 'small-50x14' && isPriceOutOfRange(this.goldPrice) && prepared.included.some((entry) => entry.stampSource === 'fallback')) {
        confirmThenSubmit(
          this.$t('view.stock.printBarcode.goldPriceOutOfRangeMsg', { price: this.goldPrice, min: MIN_PRICE_PER_GRAM, max: MAX_PRICE_PER_GRAM }),
          this.$t('view.stock.printBarcode.goldPriceOutOfRangeTitle'),
          () => this.confirmStampThenPrint(prepared, unmarkedLabels),
          { confirmText: this.$t('view.stock.printBarcode.goldPriceMissingConfirm'), cancelText: this.$t('common.btn.cancel') },
          'warning'
        )
        return
      }
      this.confirmStampThenPrint(prepared, unmarkedLabels)
    },

    confirmStampThenPrint(prepared, unmarkedLabels) {
      const noStamp = this.barcodeType === 'small-50x14' ? prepared.included.filter((entry) => !entry.form.goldDateStamp) : []
      if (noStamp.length > 0) {
        const list = formatCodeListForDialog([...new Set(noStamp.map((entry) => entry.row.labelCode))])
        confirmThenSubmit(
          `${this.$t('view.stock.printBarcode.goldPriceMissingMsg')}<br><br>${list}`,
          this.$t('view.stock.printBarcode.goldPriceMissingTitle'),
          () => this.confirmPrint(prepared, unmarkedLabels),
          { confirmText: this.$t('view.stock.printBarcode.goldPriceMissingConfirm'), cancelText: this.$t('common.btn.cancel') },
          'warning'
        )
        return
      }
      this.confirmPrint(prepared, unmarkedLabels)
    },

    // ตราหางป้ายต่อชิ้น: ราคาทองจากรายละเอียดสินค้าก่อน ไม่มีค่อยใช้ราคาสำรอง (ไม่มีทั้งคู่ = ว่าง)
    applyGoldStamps(entries, fallbackGoldPrice) {
      const now = new Date()
      const reference = resolveBatchReference(entries.map((entry) => entry.row.materials), fallbackGoldPrice)
      entries.forEach((entry) => {
        const resolved = resolvePieceGoldStamp(entry.row.materials, fallbackGoldPrice, now, reference)
        entry.form.goldDateStamp = resolved.stamp
        entry.stampSource = resolved.source
        entry.stampPrice = resolved.pricePerGram
        entry.stampAmbiguous = resolved.ambiguous || resolved.outOfRange
      })
    },

    buildStampPreviewMessage(entries) {
      const perRow = new Map()
      entries.forEach((entry) => {
        if (!perRow.has(entry.row.rowKey)) perRow.set(entry.row.rowKey, entry)
      })
      const MAX_LINES = 10
      const sourceKey = {
        material: 'stampFromMaterial',
        fallback: 'stampFromFallback'
      }
      const all = [...perRow.values()]
      const lines = all.slice(0, MAX_LINES).map((entry) => {
        const text = entry.form.goldDateStamp
          ? `${formatStampDisplay(entry.form.goldDateStamp)} · ${this.$t('view.stock.printBarcode.stampPricePerGram', { price: Number(entry.stampPrice).toLocaleString('en-US') })} · ${this.$t(`view.stock.printBarcode.${sourceKey[entry.stampSource]}`)}${entry.stampAmbiguous ? ` · ${this.$t('view.stock.printBarcode.stampCheckPrice')}` : ''}`
          : this.$t('view.stock.printBarcode.stampNone')
        return `${escapeHtml(entry.row.labelCode)}: ${text}`
      })
      if (all.length > MAX_LINES) {
        lines.push(this.$t('view.stock.printBarcode.stampListMore', { count: all.length - MAX_LINES }))
      }
      return `<b>${this.$t('view.stock.printBarcode.stampListTitle')}</b><br>${lines.join('<br>')}`
    },

    confirmPrint(prepared, unmarkedLabels) {
      const labels = prepared.included.reduce((sum, entry) => sum + entry.form.print, 0)
      const itemCount = new Set(prepared.included.map((entry) => entry.row.rowKey)).size
      let message = this.$t('view.stock.printBarcode.confirmMsg', { count: itemCount, labels })
      if (unmarkedLabels > 0) {
        message += `<br><br>${this.$t('view.stock.printBarcode.unitNoMissing', { count: unmarkedLabels })}`
      }
      if (prepared.skipped.length > 0) {
        const list = formatCodeListForDialog(prepared.skipped.map((entry) => entry.row.labelCode))
        message += `<br><br>${this.$t(`view.stock.printBarcode.${prepared.skippedKey}`, {
          count: prepared.skipped.length,
          list
        })}`
      }

      if (this.barcodeType === 'small-50x14') {
        message += `<br><br>${this.buildStampPreviewMessage(prepared.included)}`
      }

      confirmThenSubmit(
        message,
        this.$t('view.stock.printBarcode.confirmTitle'),
        () => this.sendEntries(prepared.included),
        { confirmText: this.$t('common.btn.confirm'), cancelText: this.$t('common.btn.cancel') },
        'question'
      )
    },

    async sendEntries(entries) {
      const forms = entries.map((entry) => entry.form)
      this.statusMessage = ''
      this.failedEntries = []
      this.progress = { done: 0, total: forms.reduce((sum, form) => sum + form.print, 0) }
      this.isPrinting = true

      const res = await this.zebraPrinter.fetchZebraPrints({
        formValue: forms,
        skipLoading: true,
        onProgress: (done, total) => {
          this.progress = { done, total }
        }
      })

      this.isPrinting = false
      this.handlePrintResult(res, entries)
    },

    handlePrintResult(res, entries) {
      const failedIndexes = res?.summary?.failedIndexes
      const failureTitle = this.$t('common.printer.printFailedTitle')

      if (res?.status === 'success') {
        this.statusMessage = this.$t('view.stock.printBarcode.printDone', { labels: this.progress.total })
        return
      }

      if (Array.isArray(failedIndexes) && failedIndexes.length > 0) {
        this.failedEntries = failedIndexes.map((index) => entries[index])
        this.statusMessage = this.$t('view.stock.printBarcode.partialFailed')
      } else if (res?.status === 'partial') {
        this.statusMessage = this.$t('view.stock.printBarcode.retryLegacyUnknown')
      }

      error(res?.message || failureTitle, failureTitle)
    },

    onRetryFailed() {
      if (this.failedEntries.length === 0) return
      this.sendEntries(this.failedEntries)
    }
  }
}
</script>

<style lang="scss" scoped>
.no-dash-notice {
  margin-top: var(--sp-md);
}

.not-found-box {
  margin-top: var(--sp-md);
  padding: var(--sp-sm) var(--sp-md);
  border-radius: var(--radius-sm);
  background: var(--status-open-bg);
  color: var(--base-font-color);
  font-size: var(--fs-sm);

  .bi {
    color: var(--status-open);
  }
}

.not-found-title {
  font-weight: 700;
}

.not-found-codes {
  margin-top: var(--sp-xs);
  word-break: break-all;
}
</style>
