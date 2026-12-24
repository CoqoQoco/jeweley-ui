<template>
  <div>
    <modal :showModal="isShowModal" @closeModal="closeModal" width="1200px" :isShowActionPart="true" headerVariant="main">
      <template #title>
        <span class="title-text-lg d-block">{{ $t('view.stock.product.editTitle', { stockNumber: stock.stockNumber }) }}</span>
      </template>
      <template #content>
        <form @submit.prevent="onSubmit" id="stock-update-form">
          <div>
            <!-- Image Section -->
            <SectionCardGeneric :title="$t('view.stock.product.imageProduct')" class="modal-section">
              <div v-if="imageStage === 'SHOW'" class="image-preview-box">
                <div class="image-preview">
                  <imagePreview
                    v-if="stock.imagePath"
                    :imageName="stock.imagePath"
                    :type="type"
                    :width="150"
                    :height="150"
                    :preview="true"
                    class="image-body"
                  />
                  <img
                    v-else
                    src="@/assets/no-image.png"
                    :width="150"
                    :height="150"
                    alt="No Image"
                    class="image-body no-image"
                  />
                </div>
                <div class="mt-3 image-action-group">
                  <ButtonGeneric
                    variant="main"
                    icon="bi-images"
                    :label="$t('view.stock.product.selectImage')"
                    @click="onSelectImage('SELECT')"
                  />
                  <ButtonGeneric
                    variant="outline"
                    icon="bi-cloud-arrow-up"
                    :label="$t('view.stock.product.uploadFromDevice')"
                    class="ml-2"
                    @click="triggerDeviceUpload"
                  />
                </div>
                <input
                  type="file"
                  ref="deviceFileInput"
                  accept=".jpg,.jpeg,image/jpeg"
                  class="d-none"
                  @change="onDeviceFileChange"
                />
              </div>

              <div v-else-if="imageStage === 'SELECT'" class="image-select-stage">
                <div class="mb-2 d-flex align-items-center">
                  <InputTextGeneric
                    v-model="search"
                    :placeholder="$t('view.stock.product.imageSearchPlaceholder')"
                    @keyup.enter="onSearchImage"
                  />
                  <ButtonGeneric
                    variant="main"
                    icon="bi-search"
                    class="ml-2"
                    :title="$t('common.btn.search')"
                    @click="onSearchImage"
                  />
                </div>

                <BaseDataTable
                  :items="latestImage"
                  :totalRecords="latestImageTotalRecords"
                  :first="skip"
                  :columns="imageColumns"
                  :perPage="take"
                  :selectionMode="true"
                  :itemsSelection="selectedItems"
                  :selectionType="selectionType"
                  scrollHeight="250px"
                  @update:itemsSelection="updateSelection"
                  @page="handlePageChange"
                  @sort="handleSortChange"
                >
                  <template #imageTemplate="{ data }">
                    <imagePreview
                      :imageName="data.path"
                      :path="data.path"
                      :type="type"
                      :width="40"
                      :height="40"
                      :preview="true"
                    />
                  </template>

                  <template #paginator-buttons>
                    <ButtonGeneric variant="outline" :label="$t('common.btn.cancel')" @click="onSelectImage('SHOW')" />
                    <ButtonGeneric
                      variant="main"
                      :label="$t('common.btn.confirm')"
                      class="ml-2"
                      :disabled="!selectedItems.length"
                      @click="onSelect"
                    />
                  </template>
                </BaseDataTable>
              </div>
            </SectionCardGeneric>

            <!-- Product Information Section -->
            <SectionCardGeneric :title="$t('view.stock.product.stockInfo')" class="modal-section">
              <p v-if="sharedOtherCount > 0" class="sku-shared-hint">
                <i class="bi bi-info-circle"></i>
                {{ $t('view.stock.product.skuSharedHint', { count: sharedOtherCount }) }}
              </p>

              <div class="form-row two-col">
                <FormFieldGeneric :label="$t('view.stock.product.productNumber')" :required="true">
                  <InputTextGeneric v-model="stock.productNumber" :placeholder="$t('view.stock.product.productNumber')" :required="true" />
                </FormFieldGeneric>
                <FormFieldGeneric :label="$t('view.stock.product.mold')" :required="true">
                  <InputTextGeneric v-model="stock.mold" :placeholder="$t('view.stock.product.placeholderMold')" :required="true" />
                </FormFieldGeneric>
              </div>

              <div class="form-row two-col">
                <FormFieldGeneric :label="$t('view.stock.product.productNameEn')" :required="true">
                  <InputTextGeneric v-model="stock.productNameEn" :placeholder="$t('view.stock.product.productNameEn')" :required="true" />
                </FormFieldGeneric>
                <FormFieldGeneric :label="$t('view.stock.product.productNameTh')" :required="true">
                  <InputTextGeneric v-model="stock.productNameTh" :placeholder="$t('view.stock.product.productNameTh')" :required="true" />
                </FormFieldGeneric>
              </div>

              <div class="form-row two-col">
                <FormFieldGeneric :label="$t('common.field.quantity')" :required="true">
                  <InputTextGeneric v-model="stock.qty" type="number" :step="'any'" :min="0" placeholder="0" :required="true" :readonly="true" />
                  <small class="qty-readonly-hint">{{ $t('view.stock.product.qtyReadonlyHint') }}</small>
                </FormFieldGeneric>
                <FormFieldGeneric :label="$t('view.stock.product.salePrice')" :required="true">
                  <PriceInputGeneric ref="priceInput" v-model="stock.productPrice" :required="true" />
                </FormFieldGeneric>
              </div>

              <div class="form-row two-col">
                <FormFieldGeneric :label="$t('view.stock.product.size')">
                  <InputTextGeneric
                    v-model="stock.size"
                    :placeholder="$t('view.stock.product.placeholderSize')"
                    :required="isRequiredSizeField(stock.productType)"
                  />
                </FormFieldGeneric>
                <FormFieldGeneric :label="$t('view.stock.product.earringStemSize')">
                  <InputTextGeneric v-model="stock.earringStemSize" />
                </FormFieldGeneric>
              </div>

              <div class="form-row two-col">
                <FormFieldGeneric :label="$t('view.stock.product.productType')">
                  <DropdownGeneric
                    v-model="stock.productType"
                    :options="masterProductType"
                    optionLabel="description"
                    optionValue="code"
                    :showClear="false"
                    :placeholder="$t('view.stock.product.selectProductType')"
                  />
                </FormFieldGeneric>
                <FormFieldGeneric :label="$t('view.stock.product.storageLocation')">
                  <DropdownGeneric
                    v-model="stock.location"
                    :options="locationOptions"
                    optionLabel="label"
                    optionValue="value"
                    :showClear="!isMultiLocationLot"
                    :disabled="isMultiLocationLot"
                    :placeholder="$t('view.stock.product.selectStorageLocation')"
                  />
                  <small v-if="isMultiLocationLot" class="qty-readonly-hint">{{ $t('view.stock.product.locationEditHint') }}</small>
                </FormFieldGeneric>
              </div>
            </SectionCardGeneric>

            <!-- Materials Section -->
            <SectionCardGeneric :title="$t('view.stock.product.materialsTitle')" class="modal-section">
              <div class="section-toolbar mb-2">
                <ButtonGeneric
                  variant="main"
                  icon="bi-plus-lg"
                  :label="$t('view.stock.product.addMaterial')"
                  @click="addMaterialItem(stock.materials)"
                />
              </div>

              <BaseDataTable :items="stock.materials" :columns="materialColumns" :paginator="false">
                <template #typeTemplate="{ data }">
                  <DropdownGeneric
                    v-model="data.type"
                    :options="masterMaterialType"
                    optionLabel="description"
                    optionValue="value"
                    :placeholder="$t('view.stock.product.selectMaterialType')"
                    class="w-full"
                  />
                </template>

                <template #typeCodeTemplate="{ data }">
                  <div v-if="data.type === 'Gold' || data.type === 'Silver'">
                    <DropdownGeneric
                      v-model="data.typeCode"
                      :options="masterGold"
                      optionLabel="description"
                      optionValue="code"
                      :placeholder="$t('view.stock.product.selectGold')"
                      :showClear="!!data.typeCode"
                      class="w-full"
                    />
                  </div>
                  <div v-else-if="data.type === 'Gem'">
                    <DropdownGeneric
                      v-model="data.typeCode"
                      :options="masterGem"
                      optionLabel="description"
                      optionValue="nameEn"
                      :placeholder="$t('view.stock.product.selectGem')"
                      :showClear="!!data.typeCode"
                      class="w-full"
                    />
                  </div>
                  <div v-else-if="data.type === 'Diamond'" class="text-muted text-center">
                    <span>—</span>
                  </div>
                  <div v-else class="text-muted text-center">
                    <small>{{ $t('view.stock.product.selectTypeFirst') }}</small>
                  </div>
                </template>

                <template #gradeTemplate="{ data }">
                  <AutoCompleteGeneric
                    v-if="data.type === 'Diamond'"
                    :modelValue="data.typeCode"
                    :staticOptions="diamondGradeOptions(data.typeCode)"
                    :useStaticList="true"
                    optionLabel="nameEn"
                    :dropdown="true"
                    :forceSelection="false"
                    :minLength="0"
                    :placeholder="$t('view.stock.product.selectDiamond')"
                    class="w-full"
                    @update:modelValue="val => onGradeChange(val, data)"
                  />
                  <span v-else class="text-muted text-center d-block">—</span>
                </template>

                <template #sizeTemplate="{ data }">
                  <InputTextGeneric v-model="data.size" :placeholder="$t('view.stock.product.size')" />
                </template>

                <template #regionTemplate="{ data }">
                  <InputTextGeneric v-model="data.region" :placeholder="$t('view.stock.product.origin')" />
                </template>

                <template #qtyTemplate="{ data }">
                  <div class="input-pair">
                    <InputTextGeneric type="number" v-model="data.qty" :placeholder="$t('common.field.quantity')" :min="0" :step="'any'" />
                    <DropdownGeneric
                      v-model="data.qtyUnit"
                      :options="unitOptions(data.qtyUnit, qtyUnitOptions)"
                      optionLabel="label"
                      optionValue="value"
                      :placeholder="$t('view.stock.product.unit')"
                    />
                  </div>
                </template>

                <template #weightTemplate="{ data }">
                  <div class="input-pair">
                    <InputTextGeneric
                      type="number"
                      v-model="data.weight"
                      :placeholder="$t('common.field.weight')"
                      :min="0"
                      :step="'any'"
                    />
                    <DropdownGeneric
                      v-model="data.weightUnit"
                      :options="unitOptions(data.weightUnit, weightUnitOptions)"
                      optionLabel="label"
                      optionValue="value"
                      :placeholder="$t('view.stock.product.unit')"
                    />
                  </div>
                </template>

                <template #priceWeightTemplate="{ data }">
                  <InputTextGeneric
                    type="number"
                    :modelValue="data.priceWeight || null"
                    :min="0"
                    :step="0.01"
                    @update:modelValue="(val) => onPriceWeightInput(data, val)"
                  />
                </template>

                <template #priceTemplate="{ data }">
                  <InputTextGeneric type="number" v-model="data.price" :placeholder="$t('common.field.price')" :min="0" :step="0.01" />
                </template>

                <template #actionTemplate="{ index }">
                  <ButtonGeneric
                    variant="red"
                    icon="bi-trash"
                    :title="$t('common.btn.delete')"
                    @click="removeMaterialItem(stock, index)"
                  />
                </template>
              </BaseDataTable>
            </SectionCardGeneric>
          </div>
        </form>
      </template>
      <template #action>
        <ButtonGeneric variant="main" icon="bi-save" :label="$t('common.btn.save')" type="submit" form="stock-update-form" />
        <ButtonGeneric variant="outline" :label="$t('common.btn.cancel')" class="ml-2" @click="closeModal" />
      </template>
    </modal>

    <PriceOutlierConfirmModal
      :isShow="priceCheckModal.show"
      :outliers="priceCheckModal.outliers"
      @edit="onPriceCheckEdit"
      @useSuggested="onPriceCheckUseSuggested"
      @confirm="onPriceCheckConfirm"
    />
  </div>
</template>

<script>
import { defineAsyncComponent } from 'vue'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import PriceInputGeneric from '@/components/generic/PriceInputGeneric.vue'
import PriceOutlierConfirmModal from '@/components/modal/price-outlier-confirm-modal.vue'
import FormFieldGeneric from '@/components/generic/FormFieldGeneric.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import SectionCardGeneric from '@/components/generic/SectionCardGeneric.vue'
import DropdownGeneric from '@/components/prime-vue/DropdownGeneric.vue'
import AutoCompleteGeneric from '@/components/prime-vue/AutoCompleteGeneric.vue'
import { confirmThenSubmit } from '@/composables/useConfirmSubmit.js'
import priceCheckConfirm from '@/composables/usePriceCheckConfirm.js'
import { warning, success } from '@/services/alert/sweetAlerts.js'
import { compressOptimalImage } from '@/services/helper/file/compress-image.js'
import { resolveGoldTypeWord } from '@/services/helper/barcode/gold-type-name.js'
import { resolvePriceFromPriceWeight, normalizePriceWeight } from '@/services/helper/stock/material-price-weight.js'

const modal = defineAsyncComponent(() => import('@/components/modal/modal-view.vue'))
const imagePreview = defineAsyncComponent(() => import('@/components/prime-vue/ImagePreview.vue'))
const BaseDataTable = defineAsyncComponent(() =>
  import('@/components/prime-vue/DataTableWithPaging.vue')
)

import { stockProductImageApiStor } from '@/stores/modules/api/stock/image-api.js'
import { usrStockProductApiStore } from '@/stores/modules/api/stock/product-api.js'
import { useMasterApiStore } from '@/stores/modules/api/master-store.js'
import { useStockLocationApiStore } from '@/stores/modules/api/stock/stock-location-api.js'
import { isMultiLocation } from '@/services/utils/stock-location.js'

export default {
  components: {
    modal,
    imagePreview,
    BaseDataTable,
    DropdownGeneric,
    AutoCompleteGeneric,
    InputTextGeneric,
    PriceInputGeneric,
    PriceOutlierConfirmModal,
    FormFieldGeneric,
    ButtonGeneric,
    SectionCardGeneric
  },

  mixins: [priceCheckConfirm],

  setup() {
    const stockProductImageStore = stockProductImageApiStor()
    const productStore = usrStockProductApiStore()
    const masterStore = useMasterApiStore()
    const stockLocationStore = useStockLocationApiStore()
    return { stockProductImageStore, productStore, masterStore, stockLocationStore }
  },

  props: {
    isShow: {
      type: Boolean,
      required: true,
      default: false
    },
    modelStock: {
      type: Object,
      required: true,
      default: () => ({})
    }
  },

  computed: {
    sharedOtherCount() {
      return this.skuPieceCount > 1 ? this.skuPieceCount - 1 : 0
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
    masterProductType() {
      return this.masterStore.productType
    },
    isMultiLocationLot() {
      return isMultiLocation(this.stock)
    },
    locationOptions() {
      const options = this.stockLocationStore.all
        .filter((item) => item.isActive)
        .map((item) => ({ value: item.code, label: `${item.code} — ${item.nameTh}` }))
      if (this.stock.location && !options.some((o) => o.value === this.stock.location)) {
        options.push({ value: this.stock.location, label: this.stock.location })
      }
      return options
    },
    materialColumns() {
      return [
        { field: 'type', header: this.$t('view.stock.product.materialType'), sortable: false, width: '110px', minWidth: '110px' },
        { field: 'typeCode', header: this.$t('view.stock.product.materialCode'), sortable: false, width: '140px', minWidth: '140px' },
        { field: 'grade', header: this.$t('view.stock.product.materialGrade'), sortable: false, width: '110px', minWidth: '110px' },
        { field: 'size', header: this.$t('view.stock.product.size'), sortable: false, width: '80px', minWidth: '80px' },
        { field: 'region', header: this.$t('view.stock.product.origin'), sortable: false, width: '90px', minWidth: '90px' },
        { field: 'qty', header: this.$t('common.field.quantity'), sortable: false, width: '150px', minWidth: '150px' },
        { field: 'weight', header: this.$t('common.field.weight'), sortable: false, width: '160px', minWidth: '160px' },
        { field: 'priceWeight', header: this.$t('view.stock.product.priceWeight'), sortable: false, width: '100px', minWidth: '100px' },
        { field: 'price', header: this.$t('common.field.price'), sortable: false, width: '110px', minWidth: '110px' },
        { field: 'action', header: '', sortable: false, width: '50px', minWidth: '50px' }
      ]
    },
    masterMaterialType() {
      return [
        { value: 'Gold', description: this.$t('view.stock.product.materialTypeGold') },
        { value: 'Silver', description: this.$t('view.stock.product.materialTypeSilver') },
        { value: 'Diamond', description: this.$t('view.stock.product.materialTypeDiamond') },
        { value: 'Gem', description: this.$t('view.stock.product.materialTypeGem') }
      ]
    },
    imageColumns() {
      return [
        { field: 'image', header: '', width: '60px', sortable: false, align: 'center' },
        { field: 'name', header: this.$t('view.stock.product.imageName'), sortable: false, minWidth: '150px' },
        { field: 'createDate', header: this.$t('view.stock.product.imageCreateDate'), sortable: false, format: 'datetime', minWidth: '150px' },
        { field: 'remark', header: this.$t('view.stock.product.imageDetailHeader'), sortable: false, minWidth: '150px' }
      ]
    }
  },

  watch: {
    isShow: {
      async handler(val) {
        this.isShowModal = val
        if (val) {
          await this.masterStore.fetchProductType()
          await this.masterStore.fetchDiamondGrade()
          await this.masterStore.fetchGem()
          await this.stockLocationStore.fetchAllForMap()
          await this.loadSkuPieceCount()
        }
      },
      immediate: true
    },
    modelStock: {
      handler(val) {
        if (!val) return
        this.stock = { ...val }
        this.originalPrice = Number(val.productPrice) || 0
        this.skuPieceCount = Number(val.skuPieceCount) || 0
      },
      immediate: true
    }
  },

  data() {
    return {
      isShowModal: false,
      type: 'STOCK-PRODUCT',
      stock: {},
      originalPrice: 0,
      skuPieceCount: 0,
      imageStage: 'SHOW',
      search: null,
      take: 10,
      skip: 0,
      sort: [],
      latestImage: [],
      latestImageTotalRecords: 0,
      selectedItems: [],
      selectionType: 'single',
      qtyUnitOptions: [
        { value: 'pc', label: 'pc' },
        { value: 'เม็ด', label: 'เม็ด' },
        { value: 'ชิ้น', label: 'ชิ้น' }
      ],
      weightUnitOptions: [
        { value: 'g.', label: 'g.' },
        { value: 'ct.', label: 'ct.' }
      ]
    }
  },

  methods: {
    async loadSkuPieceCount() {
      const stockNumber = this.stock.stockNumber
      if (!stockNumber || this.stock.skuPieceCount !== undefined) return
      const res = await this.productStore.fetchDataGet({ formValue: { stockNumber }, skipError: true })
      if (this.isShowModal && this.stock.stockNumber === stockNumber) {
        this.skuPieceCount = Number(res?.skuPieceCount) || 0
      }
    },

    onClear() {
      this.skuPieceCount = 0
      this.stock = {}
      this.imageStage = 'SHOW'
      this.search = null
      this.selectedItems = []
      this.latestImage = []
      this.skip = 0
    },

    closeModal() {
      this.$emit('closeModal')
      this.onClear()
    },

    isRequiredSizeField(data) {
      return ['G', 'B', 'R'].includes(data)
    },

    unitOptions(current, base) {
      if (current && !base.some((opt) => opt.value === current)) {
        return [...base, { value: current, label: current }]
      }
      return base
    },

    diamondGradeOptions(current) {
      if (current && !this.masterDiamondGrade.some((opt) => opt.nameEn === current)) {
        return [...this.masterDiamondGrade, { nameEn: current, description: current }]
      }
      return this.masterDiamondGrade
    },

    onGradeChange(value, material) {
      const next = value && typeof value === 'object' ? value.nameEn || '' : value || ''
      if (material.typeCode === next) return
      material.typeCode = next
    },

    removeMaterialItem(item, index) {
      item.materials.splice(index, 1)
    },

    onPriceWeightInput(material, val) {
      material.priceWeight = normalizePriceWeight(val)
      material.price = resolvePriceFromPriceWeight(material, material.priceWeight)
    },

    addMaterialItem(data) {
      data.push({
        type: '',
        qty: 1,
        qtyUnit: 'pc',
        weight: null,
        weightUnit: 'ct.',
        priceWeight: null,
        description: ''
      })
    },

    onSelectImage(stage) {
      this.imageStage = stage
      if (stage === 'SELECT') {
        this.fetchLatestImage()
      }
    },

    onSearchImage() {
      this.skip = 0
      this.fetchLatestImage()
    },
    async fetchLatestImage() {
      this.selectedItems = []
      const res = await this.stockProductImageStore.fetchListImage({
        take: this.take,
        skip: this.skip,
        sort: [{ field: 'createDate', dir: 'desc' }],
        search: { name: this.search, year: null },
        skipLoading: true
      })
      if (res) {
        this.latestImageTotalRecords = res.total
        this.latestImage = res.data.map((item) => ({
          id: item.id,
          name: item.name,
          year: item.year,
          remark: item.remark,
          path: item.namePath,
          createDate: item.createDate
        }))
      }
    },

    updateSelection(newSelection) {
      this.selectedItems = newSelection
    },

    handlePageChange(e) {
      this.skip = e.first
      this.take = e.rows
      this.fetchLatestImage()
    },

    handleSortChange(e) {
      this.skip = e.first
      this.take = e.rows
      this.sort = e.multiSortMeta.map((item) => ({
        field: item.field,
        dir: item.order === 1 ? 'asc' : 'desc'
      }))
      this.fetchLatestImage()
    },

    onSelect() {
      this.stock.imageName = this.selectedItems[0].name
      this.stock.imageYear = this.selectedItems[0].year
      this.stock.imagePath = this.selectedItems[0].path
      this.imageStage = 'SHOW'
    },

    triggerDeviceUpload() {
      this.$refs.deviceFileInput.click()
    },

    async onDeviceFileChange(e) {
      const file = e.target.files[0]
      if (!file) return

      if (!file.type.match(/image\/(jpeg|jpg)/i)) {
        warning(this.$t('view.stock.product.uploadFormatWarning'))
        this.$refs.deviceFileInput.value = ''
        return
      }

      const compressedFile = await compressOptimalImage(file)

      const form = new FormData()
      form.append('name', this.stock.stockNumber)
      form.append('description', '')
      form.append('image', new File([compressedFile], `${this.stock.stockNumber}.jpg`, { type: 'image/jpeg' }))

      const saveRes = await this.stockProductImageStore.fetchSaveImage({ form })
      if (!saveRes) {
        this.$refs.deviceFileInput.value = ''
        return
      }

      const res = await this.stockProductImageStore.fetchListImage({
        take: 1,
        skip: 0,
        sort: [{ field: 'createDate', dir: 'desc' }],
        search: { name: this.stock.stockNumber, year: null },
        skipLoading: true
      })

      if (res && res.data && res.data.length > 0) {
        const item = res.data[0]
        this.stock.imageName = item.name
        this.stock.imageYear = item.year
        this.stock.imagePath = item.namePath
      }

      success(this.$t('view.stock.product.imageUploadSuccess'))
      this.imageStage = 'SHOW'
      this.$refs.deviceFileInput.value = ''
    },

    async onSubmit() {
      if (!(await this.checkPriceIfChanged())) return

      confirmThenSubmit('', this.$t('view.stock.product.confirmSave'), async () => {
        this.fetchConfirm()
      })
    },

    // ตรวจราคาเฉพาะเมื่อผู้ใช้แก้ราคา — true = บันทึกต่อได้
    async checkPriceIfChanged() {
      const price = Number(this.stock.productPrice) || 0
      if (price === this.originalPrice) return true

      return await this.confirmPriceOrAbort(
        [
          {
            key: this.stock.stockNumber,
            label: this.stock.stockNumber,
            price,
            stockNumber: this.stock.stockNumber,
            moldDesign: this.stock.moldDesign || this.stock.mold,
            productTypeName: this.stock.productTypeName,
            productionType: this.stock.productionType,
            wo: this.stock.wo,
            woNumber: this.stock.woNumber
          }
        ],
        {
          onApplySuggestions: ([suggested]) => {
            if (suggested) this.stock.productPrice = suggested.price
          },
          onFocus: () => this.$refs.priceInput?.focus()
        }
      )
    },

    async fetchConfirm() {
      if (this.stock.materials && this.stock.materials.length > 0) {
        this.stock.materials.forEach((item) => {
          item.typeBarcode = this.getBarcode(item)
        })
      }

      const response = await this.productStore.fetchUpdateStockProduct({
        formValue: this.stock
      })

      if (response) {
        this.$emit('closeModal', 'fetch')
        this.onClear()
      }
    },

    getBarcode(item) {
      let display = ''

      if (item.type === 'Diamond') {
        display = `${item.qty ?? ''}${item.type ?? ''}${item.weight ?? ''}${
          item.weightUnit ? ` ${item.weightUnit}` : ''
        }${item.typeCode ? `, ${item.typeCode}` : ''}${item.size ? `, ${item.size}` : ''}`
      }

      if (item.type === 'Gold' || item.type === 'Silver') {
        display = `${item.weight ?? ``}${item.weightUnit ? ` ${item.weightUnit}` : ``}${
          resolveGoldTypeWord(item.type, item.typeCode) ? ` ${resolveGoldTypeWord(item.type, item.typeCode)}` : ``
        }`
      }

      if (item.type === 'Gem') {
        display = `${item.qty ?? ''}${item.typeCode ?? ''}${item.weight ?? ''}${
          item.weightUnit ? ` ${item.weightUnit}` : ``
        }${item.size ? `, ${item.size}` : ''}`
      }

      return display
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';
@import '@/assets/scss/responsive-style/web';

.modal-section {
  margin-bottom: var(--sp-lg);

  &:last-child {
    margin-bottom: 0;
  }
}

.form-row {
  margin-bottom: var(--sp-lg);

  &.two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--sp-lg);
  }

  @media (max-width: 1024px) {
    &.two-col {
      grid-template-columns: 1fr;
    }
  }

  &:last-child {
    margin-bottom: 0;
  }
}

.full-width {
  grid-column: 1 / -1;
}

.image-preview-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--sp-2xl);
  border: 2px dashed var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-highlight-bg);

  .image-preview {
    margin-bottom: var(--sp-lg);
  }

  .image-body {
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-md);

    &.no-image {
      opacity: 0.6;
    }
  }
}

.image-action-group {
  display: flex;
  align-items: center;
}

.image-select-stage {
  width: 100%;
}

.section-toolbar {
  display: flex;
  justify-content: flex-end;
}

.input-pair {
  display: flex;
  gap: var(--sp-xs);

  > :first-child {
    flex: 1;
    min-width: 60px;
  }

  > :last-child {
    flex: 0 0 70px;
  }
}

.w-full {
  width: 100%;
}

.sku-shared-hint {
  margin: 0 0 var(--sp-lg);
  color: var(--base-sub-color);
  font-size: var(--fs-sm);
}

.qty-readonly-hint {
  display: block;
  margin-top: var(--sp-xs);
  color: var(--base-sub-color);
  font-size: var(--fs-sm);
}
</style>
