<template>
  <div class="app-container">
    <headerView
      ref="header"
      :model="data"
      :modelHeader="header"
      :modelGem="gems"
      :showMetalSelect="needsMetalSelect"
      :selectedMetal="selectedProductionType"
      :metalError="metalError"
      :masterGold="masterGold"
      @update:selectedMetal="onSelectMetal"
      @onFetch="onFetch"
    />

    <div class="form-col-container mt-2">
      <form @submit.prevent="onSubmit">
        <ProductFormTable
          v-model:selectedItems="selectedItems"
          :form="form"
          :itemsToDisable="itemsToDisable"
          :itemsToPreSelect="itemsToPreSelect"
          :scrollHeight="scrollHeight"
          :columns="columns"
          :materialColumns="materialColumns"
          :formBarcode="formBarcode"
          :type="type"
          :locationOptions="locationOptions"
          :goldNotes="goldNotes"
          :masterStud="masterStud"
          :masterMaterialType="masterMaterialType"
          :masterGold="masterGold"
          :masterDiamondGrade="masterDiamondGrade"
          :masterGem="masterGem"
          :requiredStud="requiredStud"
          :isOnDraft="isOnDraft"
          :isSilverPlan="isSilverPlan"
          :needsMetalSelect="needsMetalSelect"
          :data="data"
          @searchProductName="onSearchProductName"
          @selectImage="onSelectImage"
          @addMaterial="addMaterialItem"
          @removeMaterial="removeMaterialItem"
          @updateTypeBarcode="updateTypeBarcode"
          @loadFromBreakdown="onLoadFromBreakdown"
          @editAllMaterials="onEditAllMaterials"
          @fetchDraft="fetchDraft"
          @productNumberChange="onProductNumberChanged"
          @submit="onSubmit"
          @adjustBreakdown="onAdjustBreakdown"
          @selectImageBulk="onSelectImageBulk"
        />
      </form>
    </div>

    <modalSelectImage
      :isShow="isShow.imageSelect"
      :modelStock="stockUpdate"
      :bulkMode="imageBulkMode"
      :selectedCount="selectableSelectedCount"
      :pendingCount="pendingStockCount"
      :defaultSearch="data.mold || ''"
      :receiptNumber="data.receiptNumber || ''"
      @select="updateImage"
      @closeModal="closeModal"
    />

    <PriceOutlierConfirmModal
      :isShow="priceCheckModal.show"
      :outliers="priceCheckModal.outliers"
      @edit="onPriceCheckEdit"
      @useSuggested="onPriceCheckUseSuggested"
      @confirm="onPriceCheckConfirm"
    />

    <GoldMismatchConfirmModal
      :isShow="goldCheckModal.show"
      :rows="goldCheckModal.rows"
      @edit="onGoldCheckEdit"
      @confirm="onGoldCheckConfirm"
    />

    <modalBarcodePrint :isShow="isShow.barcodePrint" :modelStock="res" @closeModal="closeModal" />

    <modalSearchProductName
      :isShow="isShow.searchProductName"
      :modelStock="stockUpdate"
      :mode="searchProductNameType"
      @select="updateProductName"
      @closeModal="closeModal"
    />

    <modalEditAllMaterials
      :isShow="isShow.editAllMaterials"
      :selectedStocks="selectedItems"
      :breakdownData="data.breakDown || []"
      :isSilverPlan="isSilverPlan"
      :masterMaterialType="masterMaterialType"
      :masterGold="masterGold"
      :masterDiamondGrade="masterDiamondGrade"
      :masterGem="masterGem"
      @saveMaterials="applyMaterialsToAll"
      @closeModal="closeModal"
    />

    <modalAdjustBreakdown
      :isShow="isShow.adjustBreakdown"
      :planData="data"
      :breakdownData="data.breakDown || []"
      :stockList="form"
      :masterMaterialType="masterMaterialType"
      :masterGold="masterGold"
      :masterDiamondGrade="masterDiamondGrade"
      :masterGem="masterGem"
      @applyBreakdown="onApplyBreakdown"
      @saveDraft="onSaveBreakdownDraft"
      @closeModal="closeModal"
    />
  </div>
</template>

<script>
import { useReceiptProductionApiStore } from '@/stores/modules/api/receipt/receipt-production-api.js'
import swAlert from '@/services/alert/sweetAlerts.js'
import { useMasterApiStore } from '@/stores/modules/api/master-store.js'
import { useStockLocationApiStore } from '@/stores/modules/api/stock/stock-location-api.js'
import { getAzureBlobUrl } from '@/config/azure-storage-config.js'
import priceCheckConfirm from '@/composables/usePriceCheckConfirm.js'
import { summarizeMaterials } from '@/services/helper/price-check/price-check.js'
import PriceOutlierConfirmModal from '@/components/modal/price-outlier-confirm-modal.vue'
import GoldMismatchConfirmModal from '@/components/modal/gold-mismatch-confirm-modal.vue'
import { useReceiptLotApiStore } from '@/stores/modules/api/receipt/receipt-lot-api.js'
import lotSuggest, { stripAllSuggestFields, stripSuggestFields } from '../components/lot-suggest-mixin.js'
import imageSuggest from '../components/image-suggest-mixin.js'
import { clearImageSuggestFlag, stripImageSuggestFields } from '../components/image-suggest.js'

import headerView from './components/production-header-view.vue'
import ProductFormTable from './components/product-form-table.vue'
import modalSelectImage from './modal/image-select-view.vue'
import modalBarcodePrint from './modal/barcode-print-view.vue'
import modalSearchProductName from './modal/search-product-name-view.vue'
import modalEditAllMaterials from './modal/edit-all-materials-view.vue'
import modalAdjustBreakdown from './modal/adjust-breakdown-view.vue'
import { isSilverMetal, normalizeProductNumber, stripGoldRunningSuffix, validateReceiptQty } from '@/services/helper/receipt-lot/receipt-lot.js'
import { isGoldOrSilverMaterial } from './gold-barcode-text.js'
import { buildMaterialBarcodeText } from './material-barcode-text.js'
import { evaluateGoldRow, formatGoldResult } from './gold-mismatch.js'

const SKU_GOLD_DEBOUNCE_MS = 500
const SKU_GOLD_BATCH_SIZE = 500

const interfaceBarcode = {
  madeIn: 'MADE IN THAILAND',
  madeInText: 'XXXXXXXXXXX',
  mold: 'RFXXXXR',
  goldType: 'XXK',
  type: 'gem'
}
const interfaceIsShow = {
  imageSelect: false,
  barcodePrint: false,
  searchProductName: false,
  editAllMaterials: false,
  adjustBreakdown: false
}

export default {
  name: 'ProductionPlanList',

  components: {
    PriceOutlierConfirmModal,
    GoldMismatchConfirmModal,
    headerView,
    ProductFormTable,
    modalSelectImage,
    modalBarcodePrint,
    modalSearchProductName,
    modalEditAllMaterials,
    modalAdjustBreakdown
  },

  mixins: [priceCheckConfirm, lotSuggest, imageSuggest],

  provide() {
    return { onSuggestInputChanged: this.onSuggestInputChanged }
  },

  setup() {
    const receiptProductionStore = useReceiptProductionApiStore()
    const masterStore = useMasterApiStore()
    const stockLocationStore = useStockLocationApiStore()
    const receiptLotStore = useReceiptLotApiStore()
    return { receiptProductionStore, masterStore, stockLocationStore, receiptLotStore }
  },

  computed: {
    needsMetalSelect() {
      return !!this.data?.wo && !this.data.gold && !(this.data.qtyRunning > 0)
    },
    isSilverPlan() {
      return isSilverMetal(this.data?.gold || this.selectedProductionType)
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
    locationOptions() {
      const options = this.stockLocationStore.all
        .filter((item) => item.isActive)
        .map((item) => ({ value: item.code, label: `${item.code} — ${item.nameTh}` }))
      const usedLocations = new Set(this.form.map((item) => item.location).filter(Boolean))
      usedLocations.forEach((loc) => {
        if (!options.some((o) => o.value === loc)) {
          options.push({ value: loc, label: loc })
        }
      })
      return options
    },
    // เลขล็อตที่แถวทองกำลังจะเติม -- ต้องรู้สี/% ของล็อตเพื่อเตือน
    topUpNumbers() {
      if (this.isSilverPlan) return []
      const numbers = this.form
        .filter((row) => !row.isReceipt && row.topUpStockNumber)
        .map((row) => normalizeProductNumber(row.topUpStockNumber))
      return [...new Set(numbers)]
    },
    // รหัสของแถวรับใหม่ที่ต้องเช็กว่ามี SKU เดิมหรือไม่
    skuGoldNumbers() {
      return this.newSkuNumbers(this.form)
    },
    goldNotes() {
      const notes = {}
      this.form.forEach((row) => {
        const result = this.describeGoldRow(row)
        if (result.warnings.length || result.info) notes[row.stockReceiptNumber] = result
      })
      return notes
    },
    requiredStud() {
      const res = this.data.productType === 'ES'
      console.log('requiredStud', res)
      return res
    },
    selectableSelectedCount() {
      return this.selectedItems.filter((x) => !x.isReceipt).length
    },
    pendingStockCount() {
      return this.form.filter((x) => !x.isReceipt).length
    },
    columns() {
      return [
        {
          field: 'no',
          header: this.$t('view.receiptStock.product.grProduction.colNo'),
          sortable: false,
          width: '50px'
        },
        {
          field: 'image',
          header: this.$t('view.receiptStock.product.grProduction.colImage'),
          sortable: false,
          width: '70px',
          align: 'center'
        },
        {
          field: 'stockReceiptNumber',
          header: this.$t('view.receiptStock.product.grProduction.colStockReceiptNumber'),
          sortable: false,
          minWidth: '140px'
        },
        {
          field: 'stockNumber',
          header: this.$t('view.receiptStock.product.grProduction.colStockNumber'),
          sortable: false,
          minWidth: '140px'
        },
        {
          field: 'productNumber',
          header: this.$t('view.receiptStock.product.grProduction.colProductNumber'),
          sortable: false,
          minWidth: '140px'
        },
        {
          field: 'moldDesign',
          header: this.$t('view.receiptStock.product.grProduction.colMoldDesign'),
          sortable: false,
          minWidth: '120px'
        },
        {
          field: 'productNameEn',
          header: this.$t('view.receiptStock.product.grProduction.colProductNameEn'),
          sortable: false,
          minWidth: '220px'
        },
        {
          field: 'productNameTh',
          header: this.$t('view.receiptStock.product.grProduction.colProductNameTh'),
          sortable: false,
          minWidth: '150px'
        }
      ]
    },
    materialColumns() {
      return [
        {
          field: 'type',
          header: this.$t('view.receiptStock.product.grProduction.matType'),
          sortable: false,
          width: '120px'
        },
        {
          field: 'typeName',
          header: this.$t('view.receiptStock.product.grProduction.colMaterialName'),
          sortable: false
        },
        {
          field: 'typeCode',
          header: this.$t('view.receiptStock.product.grProduction.matTypeCode'),
          sortable: false,
          width: '170px'
        },
        {
          field: 'qty',
          header: this.$t('view.receiptStock.product.grProduction.colQty'),
          sortable: false,
          width: '160px',
          align: 'center'
        },
        {
          field: 'priceQty',
          header: this.$t('view.receiptStock.product.grProduction.colPriceQty'),
          sortable: false,
          width: '120px',
          align: 'center'
        },
        {
          field: 'qtyWeight',
          header: this.$t('view.receiptStock.product.grProduction.colQtyWeight'),
          sortable: false,
          width: '210px',
          align: 'center'
        },
        {
          field: 'priceWeight',
          header: this.$t('view.receiptStock.product.grProduction.colPriceWeight'),
          sortable: false,
          width: '120px',
          align: 'center'
        },
        {
          field: 'totalPrice',
          header: this.$t('view.receiptStock.product.grProduction.colTotalPrice'),
          sortable: false,
          width: '150px',
          align: 'right',
          format: 'decimal2'
        },
        {
          field: 'size',
          header: this.$t('view.receiptStock.product.grProduction.matSize'),
          sortable: false,
          width: '100px'
        },
        {
          field: 'region',
          header: this.$t('view.receiptStock.product.grProduction.colRegion'),
          sortable: false,
          width: '100px'
        },
        {
          field: 'action',
          header: this.$t('view.receiptStock.product.grProduction.colManage'),
          sortable: false,
          width: '10px',
          align: 'center'
        }
      ]
    }
  },

  data() {
    return {
      isOnDraft: false,
      selectedProductionType: '',
      goldProductNumbers: {},
      metalError: '',

      isShow: { ...interfaceIsShow },
      stockUpdate: {},
      imageBulkMode: false,
      type: 'STOCK-PRODUCT',

      param: {},
      data: {},
      res: [],
      searchProductNameType: 'EN',

      header: [],
      gems: [],
      form: [],
      scrollHeight: '',

      imgTest: {
        type: 'MOLD',
        imageName: 'JEWELRY-001'
      },

      selectedItems: [],
      itemsToDisable: [],
      itemsToPreSelect: [],
      topUpLots: {},
      skuGold: {},
      skuFailed: {},
      skuGoldTimer: null,
      isSubmitChecking: false,
      loadSeq: 0, // เลขรอบการโหลดใบ — submit ที่ค้างจากรอบก่อนต้องถูกยกเลิก
      goldCheckModal: { show: false, rows: [], pending: null },

      masterMaterialType: [
        { value: 'Gold', description: 'Gold' },
        { value: 'Silver', description: 'Silver' },
        { value: 'Diamond', description: 'Diamond' },
        { value: 'Gem', description: 'Gem ' },
        { value: 'Worker', description: 'Worker ' },
        { value: 'Setting', description: 'Setting ' },
        { value: 'ETC', description: 'ETC ' }
      ],
      masterStud: [
        { value: 'lg', description: 'แป้นใหญ่' },
        { value: 'md', description: 'แป้นกลาง' },
        { value: 'sm', description: 'แป้นเล็ก' }
      ],

      btnClearImg: null,
      images: [],

      formBarcode: { ...interfaceBarcode }
    }
  },

  watch: {
    topUpNumbers(numbers) {
      this.loadTopUpLots(numbers)
    },
    skuGoldNumbers(numbers) {
      clearTimeout(this.skuGoldTimer)
      this.skuGoldTimer = setTimeout(() => this.loadSkuGold(numbers), SKU_GOLD_DEBOUNCE_MS)
    }
  },

  beforeUnmount() {
    clearTimeout(this.skuGoldTimer)
  },

  methods: {
    newSkuNumbers(rows) {
      if (this.isSilverPlan) return []
      const numbers = rows
        .filter((row) => !row.isReceipt && !row.topUpStockNumber)
        .map((row) => row.productNumber)
        .filter((number) => String(number ?? '').trim())
      return [...new Set(numbers)]
    },

    // คืนเลขล็อตที่ตรวจไม่ได้ -- การตรวจเป็นตัวช่วย API ล้มต้องยังรับสินค้าได้ และไม่จำผลที่ล้ม
    async loadTopUpLots(numbers, { skipLoading = true } = {}) {
      const failed = []
      await Promise.all(
        numbers
          .filter((number) => !(number in this.topUpLots))
          .map(async (number) => {
            try {
              const lots = await this.receiptLotStore.fetchSearch(number, {
                skipError: true,
                skipLoading
              })
              this.topUpLots[number] =
                lots.find((lot) => normalizeProductNumber(lot.stockNumber) === number) || null
            } catch {
              failed.push(number)
            }
          })
      )
      return failed
    },

    async loadSkuGold(numbers, { force = false } = {}) {
      const targets = force ? numbers : numbers.filter((number) => !(number in this.skuGold))
      const failed = []
      for (let i = 0; i < targets.length; i += SKU_GOLD_BATCH_SIZE) {
        const batch = targets.slice(i, i + SKU_GOLD_BATCH_SIZE)
        try {
          const found = await this.receiptLotStore.fetchSkuGold(batch, { skipLoading: !force })
          batch.forEach((number) => {
            this.skuGold[number] = found.find((sku) => sku.productNumber === number) || null
            delete this.skuFailed[number]
          })
        } catch {
          batch.forEach((number) => {
            delete this.skuGold[number]
            this.skuFailed[number] = true
          })
          failed.push(...batch)
        }
      }
      return failed
    },

    describeGoldRow(row) {
      const result = evaluateGoldRow({
        row,
        planType: this.data?.gold || (this.needsMetalSelect ? this.selectedProductionType : ''),
        planGoldSize: this.data?.goldSize,
        masterGold: this.masterGold || [],
        lot: this.topUpLots[normalizeProductNumber(row.topUpStockNumber)],
        sku: this.skuGold[row.productNumber]
      })
      // ตรวจ SKU ไม่ได้ = ไม่รู้ว่าคลังจะแสดงอะไร ห้ามบอกผลการบันทึก
      if (!row.topUpStockNumber && this.skuFailed[row.productNumber]) {
        result.consequences = []
        result.info = null
      }
      return formatGoldResult((key, params) => this.$t(key, params), this.$i18n.locale, result)
    },

    // items = แถวที่จะส่งจริง
    async goldMismatchRows(items) {
      const rows = items.filter((item) => !item.isReceipt)
      const topUpNumbers = this.isSilverPlan
        ? []
        : rows.map((row) => normalizeProductNumber(row.topUpStockNumber)).filter(Boolean)
      const [failedLots, failedSkus] = await Promise.all([
        this.loadTopUpLots([...new Set(topUpNumbers)], { skipLoading: false }),
        this.loadSkuGold(this.newSkuNumbers(rows), { force: true })
      ])

      return rows
        .map((row) => {
          const { warnings, consequences } = this.describeGoldRow(row)
          const uncheckedOnly = !warnings.length
          const lotNumber = normalizeProductNumber(row.topUpStockNumber)
          if (failedLots.includes(lotNumber)) {
            warnings.push(
              this.$t('view.receiptStock.product.goldMismatch.lotUnchecked', {
                stockNumber: row.topUpStockNumber
              })
            )
          }
          if (!lotNumber && failedSkus.includes(row.productNumber)) {
            warnings.push(
              this.$t('view.receiptStock.product.goldMismatch.skuUnchecked', {
                productNumber: row.productNumber
              })
            )
          }
          const key = row.stockReceiptNumber
          const label = [key, row.productNumber].filter(Boolean).join(' · ')
          return { key, label, warnings, consequences, uncheckedOnly }
        })
        .filter((row) => row.warnings.length)
    },

    onGoldCheckEdit() {
      this.goldCheckModal = { show: false, rows: [], pending: null }
      this.isSubmitChecking = false
    },

    async onGoldCheckConfirm() {
      const { pending } = this.goldCheckModal
      if (!pending) return
      this.goldCheckModal = { show: false, rows: [], pending: null }
      try {
        await this.submitReceipt(pending.items, pending.formValue)
      } finally {
        this.isSubmitChecking = false
      }
    },

    setBtnClearRef(ref) {
      this.btnClearImg = ref
    },

    checkItemSelectedLength() {
      if (this.selectedItems.length > 0) {
        return this.selectedItems.length
      }
      return 0
    },

    validateForm(formValue) {
      let isValid = true
      const productNumbers = new Set()
      let duplicateProductNumbers = []
      let qtyErrorKey = null

      if (this.needsMetalSelect && !this.selectedProductionType) {
        this.metalError = this.$t('view.receiptStock.product.receiptLot.metalSelectRequired')
        swAlert.warning(this.metalError, '', () => this.$refs.header?.focusMetal())
        return false
      }

      for (const item of formValue) {
        const formItem = this.form.find((f) => f.stockReceiptNumber === item.stockReceiptNumber)

        if (formItem && !formItem.isReceipt) {
          const isTopUp = !!formItem.topUpStockNumber

          if (!isTopUp) {
            if (!formItem.productNumber) {
              isValid = false
            } else if (!this.isSilverPlan) {
              if (productNumbers.has(formItem.productNumber)) {
                duplicateProductNumbers.push(formItem.productNumber)
                isValid = false
              } else {
                productNumbers.add(formItem.productNumber)
              }
            }

            if (!String(formItem.moldDesign ?? '').trim()) {
              isValid = false
            }

            if (!formItem.productNameEN) {
              isValid = false
            }

            if (!formItem.productNameTH) {
              isValid = false
            }
          }

          const qtyError = validateReceiptQty({ isSilver: this.isSilverPlan, qty: formItem.qty })
          if (qtyError) {
            isValid = false
            if (qtyError !== 'required') qtyErrorKey = qtyErrorKey || qtyError
          }

          if (formItem.price === null || formItem.price === undefined || formItem.price === '') {
            isValid = false
          }
        }
      }

      if (!isValid) {
        if (qtyErrorKey) {
          const msgKey = qtyErrorKey === 'goldQty' ? (this.needsMetalSelect ? 'goldQtyWarnProduction' : 'goldQtyWarnPlain') : 'silverQtyWarn'
          swAlert.warning(
            this.$t(`view.receiptStock.product.receiptLot.${msgKey}`),
            this.$t('view.receiptStock.product.receiptLot.qtyInvalidTitle')
          )
        } else if (duplicateProductNumbers.length > 0) {
          swAlert.warning(
            this.$t('view.receiptStock.product.grProduction.dupProductNumber'),
            this.$t('view.receiptStock.product.grProduction.dupProductNumberDesc', { codes: duplicateProductNumbers.join(', ') }),
            () => {
              console.log('swAlert.warning - duplicate productNumber')
            }
          )
        } else {
          swAlert.warning(this.$t('view.receiptStock.product.grProduction.requiredFields'), '', () => {
            console.log('swAlert.warning')
          })
        }
      }

      return isValid
    },

    updateSelection(newSelection) {
      this.selectedItems = newSelection
    },

    addMaterialItem(data) {
      data.push({
        type: '',
        typeName: '',
        typeCode: '',
        typeBarcode: '',
        qty: 1,
        qtyUnit: 'pc',
        qtyPrice: 0,
        qtyWeight: null,
        qtyWeightUnit: 'ct.',
        qtyWeightPrice: 0,
        size: '',
        region: ''
      })
    },

    removeMaterialItem(data, item, index) {
      item.materials.splice(index, 1)
      this.updateTypeBarcode(data, item.stockReceiptNumber)
    },

    updateFile(files) {
      this.images = files
    },

    closeModal() {
      this.searchProductNameType = 'EN'
      this.imageBulkMode = false
      this.isShow = { ...interfaceIsShow }
    },

    onSelectImage(e) {
      this.stockUpdate = { ...e }
      this.imageBulkMode = false
      this.isShow.imageSelect = true
    },

    onSelectImageBulk() {
      const targets = this.form.filter((x) => !x.isReceipt)
      if (this.selectedItems.filter((x) => !x.isReceipt).length === 0 && targets.length === 0) {
        swAlert.warning(
          this.$t('view.receiptStock.product.grProduction.selectProductFirst'),
          this.$t('view.receiptStock.product.grProduction.selectImageFirstDesc'),
          () => {
            console.log('No items available for bulk image select')
          }
        )
        return
      }

      this.stockUpdate = {}
      this.imageBulkMode = true
      this.isShow.imageSelect = true
    },

    onSearchProductName(e, type) {
      this.stockUpdate = { ...e }
      this.searchProductNameType = type
      this.isShow.searchProductName = true
    },

    updateImage(image, stock, scope = 'single') {
      let targets = []
      if (scope === 'single') {
        targets = this.form.filter((f) => f.stockReceiptNumber === stock.stockReceiptNumber)
      } else if (scope === 'selected') {
        targets = this.form.filter(
          (f) =>
            !f.isReceipt &&
            this.selectedItems.some((s) => s.stockReceiptNumber === f.stockReceiptNumber)
        )
      } else if (scope === 'all') {
        targets = this.form.filter((f) => !f.isReceipt)
      }
      targets = targets.filter((t) => !t.isReceipt)

      this.isShow.imageSelect = false
      this.imageBulkMode = false

      const overwriteCount = targets.filter(
        (t) => t.imagePath && t.imagePath !== image.path
      ).length

      if (scope !== 'single' && overwriteCount > 0) {
        swAlert.confirmSubmit(
          '',
          this.$t('view.receiptStock.product.grProduction.confirmOverwriteImage', { count: overwriteCount }),
          () => this.applyImageToStocks(targets, image)
        )
      } else {
        this.applyImageToStocks(targets, image)
      }
    },

    applyImageToStocks(targets, image) {
      targets.forEach((item) => {
        item.imageName = image.name
        item.imageYear = image.year
        item.imagePath = image.path
        clearImageSuggestFlag(item)
      })

      if (targets.length > 1) {
        swAlert.success(
          this.$t('view.receiptStock.product.grProduction.applyImageSuccess'),
          this.$t('view.receiptStock.product.grProduction.applyImageSuccessDesc', { count: targets.length })
        )
      }
    },

    updateProductName(name, stock, mode, all) {
      this.searchProductNameType = 'EN'
      this.isShow.searchProductName = false

      name = {
        ...name,
        mode: mode
      }

      const stockArray = [{ ...stock }]
      this.updateStock(name, null, stockArray, all)
    },

    updateStock(data, image, stock, all = false) {
      if (all) {
        console.log('updateProductName all')
        this.form.forEach((item) => {
          if (item.isReceipt) return

          if (image) {
            item.imageName = image.name
            item.imageYear = image.year
            item.imagePath = image.path
            clearImageSuggestFlag(item)
          }

          if (data) {
            if (data.text) {
              if (data.mode === 'EN') {
                item.productNameEN = data.text
              }
              if (data.mode === 'TH') {
                item.productNameTH = data.text
              }
            }
          }
        })
      } else {
        stock.forEach((item) => {
          const indexForm = this.form.findIndex(
            (x) => x.stockReceiptNumber === item.stockReceiptNumber
          )
          if (indexForm > -1) {
            if (image) {
              this.form[indexForm].imageName = image.name
              this.form[indexForm].imageYear = image.year
              this.form[indexForm].imagePath = image.path
              clearImageSuggestFlag(this.form[indexForm])
            }

            if (data) {
              console.log('updateStock data', data)
              if (data.text) {
                if (data.mode === 'EN') {
                  this.form[indexForm].productNameEN = data.text
                }
                if (data.mode === 'TH') {
                  this.form[indexForm].productNameTH = data.text
                }
              }
            }

            console.log('updateStock form index update', this.form[indexForm])
          }
        })
      }
    },

    updateTypeBarcode(item, index) {
      console.log('updateTypeBarcode', item, index)
      // Check if item exists
      if (!item) {
        console.warn('No item provided to updateTypeBarcode')
        return
      }

      // Check if index (stockReceiptNumber) exists
      if (!index) {
        console.warn('No index (stockReceiptNumber) provided to updateTypeBarcode')
        return
      }

      if (item.type === 'Diamond') {
        item.typeBarcode = this.getBarcode(item)
      }

      if (item.type === 'Gold' || item.type === 'Silver') {
        item.typeBarcode = this.getBarcode(item)
      }

      if (item.type === 'Gem') {
        item.typeBarcode = this.getBarcode(item)
      }

      this.updateFormBarcodeIndex(index)
    },

    updateFormBarcodeAll() {
      this.form.forEach((item) => {
        item.barcodeGems = []
        if (item.materials.length > 0) {
          item.materials.forEach((mat) => {
            if (mat.type === 'Gold' || mat.type === 'Silver') {
              item.barcodeGold = this.getBarcode(mat)
            }

            if (mat.type === 'Diamond') {
              let display = this.getBarcode(mat)
              item.barcodeGems.push(display)
            }

            if (mat.type === 'Gem') {
              let display = this.getBarcode(mat)
              item.barcodeGems.push(display)
            }
          })
        }
      })
    },

    updateFormBarcodeIndex(index) {
      const item = this.form.find((x) => x.stockReceiptNumber === index)

      // Check if item exists before accessing its properties
      if (!item) {
        console.warn('No item found with stockReceiptNumber:', index)
        return
      }

      // Initialize barcode properties if they don't exist
      if (!item.barcodeGems) {
        item.barcodeGems = []
      }
      if (!item.barcodeGold) {
        item.barcodeGold = ''
      }

      if (item.materials && item.materials.length > 0) {
        item.barcodeGems = []
        item.materials.forEach((mat) => {
          if (mat.type === 'Gold' || mat.type === 'Silver') {
            item.barcodeGold = this.getBarcode(mat)
          }

          if (mat.type === 'Diamond') {
            let display = this.getBarcode(mat)
            item.barcodeGems.push(display)
          }

          if (mat.type === 'Gem') {
            let display = this.getBarcode(mat)
            item.barcodeGems.push(display)
          }
        })
      } else {
        item.barcodeGold = ''
        item.barcodeGems = []
      }
    },

    resolveTypeBarcode(material) {
      if (this.isSilverPlan && isGoldOrSilverMaterial(material)) {
        return this.getBarcode(material)
      }
      return material.typeBarcode || this.getBarcode(material)
    },

    getBarcode(item) {
      return buildMaterialBarcodeText(item, { isSilverPlan: this.isSilverPlan })
    },

    async onSubmit(event) {
      // ปุ่มบันทึกเป็น type=submit และ emit ด้วย คลิกเดียวจึงเข้ามาสองครั้ง
      if (this.isSubmitChecking) return

      // หยิบแถวจาก form ปัจจุบัน ไม่ใช้ object ที่การเลือกจำไว้
      var confirm = this.selectedItems
        .map((item) => this.form.find((row) => row.stockReceiptNumber === item.stockReceiptNumber))
        .filter((row) => row && !row.isReceipt)
      if (!this.validateForm(confirm)) {
        event.preventDefault()
        return false
      }

      const stocksWithMaterials = confirm.map((item) => ({
        ...stripImageSuggestFields(stripAllSuggestFields(item)),
        qty: Number(item.qty),
        topUpStockNumber: item.topUpStockNumber || null,
        materials: (item.materials || []).map((m) => {
          const totalPrice =
            (Number(m.qty) || 0) * (Number(m.qtyPrice) || 0) +
            (Number(m.qtyWeight) || 0) * (Number(m.qtyWeightPrice) || 0)

          return {
            ...m,
            weight: Number(m.qtyWeight) || null,
            weightUnit: m.qtyWeightUnit,
            price: totalPrice || null
          }
        })
      }))

      const formValue = {
        wo: this.data.wo,
        woNumber: this.data.woNumber,
        receiptNumber: this.data.receiptNumber,
        Stocks: stocksWithMaterials
      }
      if (this.needsMetalSelect) formValue.productionType = this.selectedProductionType

      this.isSubmitChecking = true
      const seq = this.loadSeq
      try {
        const rows = await this.goldMismatchRows(formValue.Stocks)
        if (seq !== this.loadSeq) return
        if (rows.length) {
          this.goldCheckModal = { show: true, rows, pending: { items: confirm, formValue } }
          return
        }

        await this.submitReceipt(confirm, formValue)
      } finally {
        if (seq === this.loadSeq && !this.goldCheckModal.show) this.isSubmitChecking = false
      }
    },

    async submitReceipt(items, formValue) {
      const seq = this.loadSeq
      if (!(await this.checkPrices(items)) || seq !== this.loadSeq) return

      swAlert.confirmSubmit('', this.$t('view.receiptStock.product.grProduction.confirmSave'), async () => {
        if (seq === this.loadSeq) this.fetchConfirm(formValue)
      })
    },

    // ตรวจราคาทุกชิ้นที่กำลังจะรับเข้าคลัง — true = บันทึกต่อได้
    async checkPrices(items) {
      const entries = items.map((item) => {
        const { goldWeight, gemPrice } = summarizeMaterials(item.materials)
        return {
          key: item.stockReceiptNumber,
          label: [item.productNumber, item.productNameTH].filter(Boolean).join(' · ') || item.stockReceiptNumber,
          price: item.price,
          wo: this.data.wo,
          woNumber: this.data.woNumber,
          skuCode: item.skuCode,
          moldDesign: item.moldDesign,
          productTypeName: item.productTypeName,
          productionType: item.productionType,
          goldWeight,
          gemPrice
        }
      })

      return await this.confirmPriceOrAbort(entries, {
        onApplySuggestions: (suggestions) => {
          suggestions.forEach(({ key, price }) => {
            const target = this.form.find((f) => f.stockReceiptNumber === key)
            if (target) target.price = price
          })
        }
      })
    },

    onSelectMetal(value) {
      this.selectedProductionType = value || ''
      if (value) this.metalError = ''
      const isSilver = this.isSilverPlan
      this.form.forEach((row) => {
        if (row.isReceipt || (row.topUpStockNumber && !row.suggestAuto)) return
        const key = row.stockReceiptNumber
        if (isSilver) {
          if (!(key in this.goldProductNumbers)) {
            this.goldProductNumbers[key] = {
              productNumber: row.productNumber,
              typeBarcodes: row.materials.map((m) => m.typeBarcode)
            }
          }
          row.productNumber = stripGoldRunningSuffix(this.goldProductNumbers[key].productNumber)
          row.materials.forEach((m) => {
            if (isGoldOrSilverMaterial(m)) m.typeBarcode = this.getBarcode(m)
          })
        } else if (key in this.goldProductNumbers) {
          const saved = this.goldProductNumbers[key]
          row.productNumber = saved.productNumber
          row.materials.forEach((m, idx) => {
            if (idx in saved.typeBarcodes) m.typeBarcode = saved.typeBarcodes[idx]
          })
          delete this.goldProductNumbers[key]
        }
      })
      this.formBarcode.type = isSilver ? 'silver' : 'gem'
      this.updateFormBarcodeAll()
      this.runSuggest()
    },

    onFetch() {
      this.fetchData(true)
    },

    cancelPendingSubmit() {
      this.loadSeq++
      this.goldCheckModal = { show: false, rows: [], pending: null }
      this.finishPriceCheck(false)
      this.isSubmitChecking = false
    },

    async fetchData(skipLoading = false) {
      this.cancelPendingSubmit()
      this.selectedItems = []
      this.header = []
      this.gems = []
      this.form = []
      this.topUpLots = {}
      this.skuGold = {}
      this.skuFailed = {}
      this.itemsToDisable = []
      this.itemsToPreSelect = []

      this.data = await this.receiptProductionStore.fetchDataGetPlan({
        formValue: this.param,
        skipLoading: skipLoading
      })

      this.header.push(this.data)

      if (this.data?.gems?.length > 0) {
        this.gems.push(this.data.gems)
      }
      this.form = this.data.stocks.map((item) => ({
        ...item,
        productNameTH: item.productNameTH?.trim() || this.data.productName || '',
        productNameEN: item.productNameEN?.trim() || this.data.productName || '',
        moldDesign: item.moldDesign?.trim() || this.data.mold || '',
        location: item.location?.trim() || 'MAIN',
        price: item.price ?? 0,
        barcodeGold: '',
        barcodeGems: [],
        suggestAuto: item.suggestAuto === true,
        suggestDismissedFor: item.suggestDismissedFor || '',
        imageSuggestAuto: item.imageSuggestAuto === true,
        imageSuggestSource: item.imageSuggestSource || '',
        materials: (item.materials || []).map((m) => ({
          ...m,
          typeBarcode:
            this.isSilverPlan && isGoldOrSilverMaterial(m) ? this.getBarcode(m) : m.typeBarcode,
          regionOrigin: m.regionOrigin !== undefined ? m.regionOrigin : (m.region || '')
        }))
      }))

      this.itemsToDisable = this.form.filter((item) => item.isReceipt)
      this.itemsToPreSelect = this.form.filter((item) => item.isReceipt)

      this.formBarcode.goldType = this.data.goldSize
      this.formBarcode.mold = this.data.mold

      this.formBarcode.type = this.isSilverPlan ? 'silver' : 'gem'

      this.updateFormBarcodeAll()

      if (this.isSilverPlan) this.runSuggest()
      this.runImageSuggest(this.imageSuggestRows(), { onlyEmpty: true })
    },

    imageSuggestRows() {
      return this.form.filter((item) => !item.isReceipt)
    },

    imageSuggestKey(row) {
      return row.stockReceiptNumber
    },

    onProductNumberChanged(row) {
      this.onSuggestInputChanged(row)
      this.onImageSuggestProductChanged(row)
    },

    suggestRows() {
      return this.form.filter((item) => !item.isReceipt)
    },

    suggestIsSilver() {
      return this.isSilverPlan
    },

    suggestApply(row, lot) {
      row.topUpStockNumber = lot.stockNumber
    },

    suggestRevert(row) {
      row.topUpStockNumber = ''
    },

    async fetchDraft() {
      // โหลดใบล้ม = form ว่าง ห้ามบันทึกร่างว่างทับของเดิม
      if (!this.form.length) return
      this.isOnDraft = true

      try {
        const formValue = {
          receiptNumber: this.data.receiptNumber,
          stocks: this.form.map(stripSuggestFields),
          breakDown: this.data.breakDown
        }

        const res = await this.receiptProductionStore.fetchCreateDraft({
          formValue: formValue
        })

        if (res) {
          swAlert.success(this.$t('view.receiptStock.product.grProduction.saveDraftProductionSuccess'))
        }
      } finally {
        this.isOnDraft = false
      }
    },

    async fetchImageData() {
      try {
        switch (this.imgTest.type) {
          case 'MOLD':
            {
              // Build Azure Blob URL for mold image
              const blobPath = `Mold/${this.imgTest.imageName}-Mold.png`
              this.urlImage = getAzureBlobUrl(blobPath)
            }
            break
        }
      } catch (error) {
        console.log(error)
      }
    },

    async fetchConfirm(formValue) {
      if (this.receiptProductionStore.isConfirming(formValue.receiptNumber)) {
        swAlert.warning(this.$t('view.receiptStock.product.grProduction.savingInProgress'))
        return
      }
      this.res = []
      const response = await this.receiptProductionStore.fetchConfirm({
        formValue: formValue
      })

      // ล้างรายการที่เลือกเมื่อสำเร็จเท่านั้น โดนปฏิเสธต้องเหลือของที่กรอกไว้บนจอ
      if (response) {
        this.selectedItems = []
        this.selectedProductionType = ''
        this.goldProductNumbers = {}
        this.res = [...response.stocks]
        await this.fetchData(true)

        console.log('fetchConfirm', response)
        this.isShow.barcodePrint = true
      }
    },

    onResPrint() {
      this.isShow.barcodePrint = true
    },

    // New material management methods
    onEditAllMaterials() {
      if (this.selectedItems.length === 0) {
        swAlert.warning(
          this.$t('view.receiptStock.product.grProduction.selectProductFirst'),
          this.$t('view.receiptStock.product.grProduction.selectProductFirstDesc'),
          () => {
            console.log('No items selected for material editing')
          }
        )
        return
      }
      this.isShow.editAllMaterials = true
    },

    onLoadFromBreakdown(stockReceiptNumber) {
      if (!this.data.breakDown || this.data.breakDown.length === 0) {
        swAlert.warning(
          this.$t('view.receiptStock.product.grProduction.noBreakdownData'),
          this.$t('view.receiptStock.product.grProduction.noBreakdownDataDesc'),
          () => {
            console.log('No breakdown data available')
          }
        )
        return
      }

      // Find the specific stock item
      const stockIndex = this.form.findIndex((x) => x.stockReceiptNumber === stockReceiptNumber)
      if (stockIndex > -1) {
        // Load breakdown materials into this stock's materials array
        this.form[stockIndex].materials = this.data.breakDown.map((material) => ({
          type: material.type,
          typeName: material.typeName,
          typeNameDescription: material.typeNameDescription,
          typeCode: material.typeCode,
          typeCodeName: material.typeCodeName,
          typeBarcode: this.resolveTypeBarcode(material),
          qty: material.qty || 0,
          qtyUnit: material.qtyUnit || 'pc',
          qtyPrice: material.qtyPrice || 0,
          weight: material.qtyWeight || 0,
          weightUnit: material.qtyWeightUnit || 'g',
          qtyWeight: material.qtyWeight || 0,
          qtyWeightUnit: material.qtyWeightUnit || 'g',
          qtyWeightPrice: material.qtyWeightPrice || 0,
          size: material.size ?? '',
          region: material.region || '',
          regionOrigin: material.region || '',
          price: 0,
          isOrigin: material.isOrigin || false
        }))

        // Update barcode for this stock
        this.updateFormBarcodeIndex(stockReceiptNumber)

        swAlert.success(
          this.$t('view.receiptStock.product.grProduction.loadBreakdownSuccess'),
          this.$t('view.receiptStock.product.grProduction.loadBreakdownSuccessDesc', { count: this.data.breakDown.length }),
          () => {
            console.log('Breakdown materials loaded successfully')
          }
        )
      }
    },

    applyMaterialsToAll({ materials, selectedStocks }) {
      selectedStocks.forEach((selectedStock) => {
        const stockIndex = this.form.findIndex(
          (x) => x.stockReceiptNumber === selectedStock.stockReceiptNumber
        )
        if (stockIndex > -1) {
          // Deep copy materials to avoid reference issues, preserve regionOrigin
          this.form[stockIndex].materials = JSON.parse(JSON.stringify(materials)).map((m) => ({
            ...m,
            regionOrigin: m.regionOrigin !== undefined ? m.regionOrigin : m.region || ''
          }))

          // Update barcode for this stock
          this.updateFormBarcodeIndex(selectedStock.stockReceiptNumber)
        }
      })

      swAlert.success(
        this.$t('view.receiptStock.product.grProduction.updateMaterialsSuccess'),
        this.$t('view.receiptStock.product.grProduction.updateMaterialsSuccessDesc', { count: selectedStocks.length }),
        () => {
          console.log('Materials updated for all selected stocks')
        }
      )
    },

    // Adjust breakdown modal methods
    onAdjustBreakdown() {
      this.isShow.adjustBreakdown = true
    },

    onApplyBreakdown({ breakdown, stockNumbers }) {
      // Apply the adjusted breakdown to selected stocks
      stockNumbers.forEach((stockNumber) => {
        const stockIndex = this.form.findIndex((x) => x.stockReceiptNumber === stockNumber)
        if (stockIndex > -1) {
          // Convert breakdown materials to stock materials format
          this.form[stockIndex].materials = breakdown.map((material) => ({
            type: material.type,
            typeName: material.typeName,
            typeNameDescription: material.typeNameDescription,
            typeCode: material.typeCode,
            typeCodeName: material.typeCodeName,
            typeBarcode: this.resolveTypeBarcode(material),
            qty: material.qty || 0,
            qtyUnit: material.qtyUnit || 'pc',
            qtyPrice: material.qtyPrice || 0,
            weight: material.weight || 0,
            weightUnit: material.weightUnit || 'g',
            qtyWeight: material.qtyWeight || 0,
            qtyWeightUnit: material.qtyWeightUnit || 'g',
            qtyWeightPrice: material.qtyWeightPrice || 0,
            size: material.size ?? '',
            region: material.region || '',
            regionOrigin: material.regionOrigin !== undefined ? material.regionOrigin : (material.region || ''),
            price: 0,
            isOrigin: material.isOrigin || false
          }))

          // Update barcode for this stock
          this.updateFormBarcodeIndex(stockNumber)
        }
      })

      console.log('Breakdown applied to stocks:', stockNumbers)
    },

    onSaveBreakdownDraft({ breakdown }) {
      // Update the data breakdown with the new breakdown
      this.data.breakDown = breakdown
      console.log('Breakdown draft saved:', breakdown)
    }
  },

  created() {
    this.$nextTick(async () => {
      this.param = {
        running: this.$route.params.id
      }
      this.fetchData()

      this.fetchImageData()

      await this.masterStore.fetchGold()
      await this.masterStore.fetchGem()
      await this.masterStore.fetchDiamondGrade()
      await this.stockLocationStore.fetchAllForMap()
    })
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form';

.form-control {
  font-size: 50px;
}
.form-col-fix-col-container {
  display: grid;
  gap: 10px;
  padding: 0px;
  grid-template-columns: 1fr 2fr 1fr 1fr 1fr 1fr 2fr 1fr;
}
.form-col-fix-group-col-container {
  display: grid;
  gap: 10px;
  padding: 0px;
  grid-template-columns: 2fr 1fr;
}

.form-col-fix-2-container {
  display: grid;
  padding: 0px;
  grid-template-columns: 4fr 2fr;
}

.form-col-repeat-container {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
}

.filter-container-img {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1.5rem;
  border: 2px dashed #dddddd;
  border-radius: 8px;
  background-color: #f8f9fa;
  transition: all 0.3s ease;

  &:hover {
    border-color: #adb5bd;
  }

  .image-preview {
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: white;
    border-radius: 4px;
  }

  .image-controls {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }

  .btn {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.375rem 0.75rem;
    font-size: 0.875rem;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
      transform: translateY(-1px);
    }
  }
}

.image-body {
  border: 1px solid var(--base-color);
}

.field-error {
  border-color: red !important;
  background-color: #ffeeee !important;
}

.input-group-prepend .btn,
.input-group-append .btn {
  position: relative;
  z-index: 0 !important;
}

.group-title {
  display: flex;
  flex-direction: column;
}
</style>
