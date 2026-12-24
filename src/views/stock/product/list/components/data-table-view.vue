<template>
  <div class="mt-2">
    <BaseDataTable
      :items="productStore.dataSearch.data"
      :totalRecords="productStore.dataSearch.total"
      :first="skip"
      dataKey="stockNumber"
      :columns="columns"
      :perPage="take"
      :expandable="true"
      class="base-data-table"
      @page="handlePageChange"
      @sort="handleSortChange"
    >
      <template #actionTemplate="{ data }">
        <div class="btn-action-container">
          <a
            :href="getDetailHref(data)"
            target="_blank"
            rel="noopener"
            class="btn btn-sm view-link"
            :title="$t('common.btn.view')"
          >
            <i class="bi bi-eye"></i>
          </a>
          <ButtonGeneric variant="outline" icon="bi-pencil" :title="$t('common.btn.edit')" @click="onUpdate(data)" />
        </div>
      </template>

      <!-- Image Column -->
      <template #imageTemplate="{ data }">
        <div class="image-container">
          <div v-if="data.imagePath">
            <imagePreview
              :imageName="data.imagePath"
              :type="type"
              :width="25"
              :height="25"
            />
          </div>
        </div>
      </template>

      <template #woTextTemplate="{ data }">
        <div>
          {{ getWoText(data) }}
        </div>
      </template>

      <template #stockNumberTemplate="{ data }">
        <div class="stock-number-cell">
          <span>{{ data.stockNumber }}</span>
          <BarcodeButtonGeneric :value="stripStockNumberDash(data.stockNumber)" />
        </div>
      </template>

      <template #stockNumberOriginTemplate="{ data }">
        <div class="stock-number-cell">
          <span>{{ data.stockNumberOrigin }}</span>
          <BarcodeButtonGeneric :value="data.stockNumberOrigin" />
        </div>
      </template>

      <!-- ยอดของ "ล็อตนี้" (piece เดียว) — ยอดรวม SKU ทั้งหมดดูได้ที่แถบขยาย -->
      <template #pieceQtyTemplate="{ data }">
        <span>{{ formatDecimal(getPieceQty(data), 2) }}</span>
      </template>

      <template #pieceQtyReservedTemplate="{ data }">
        <span>{{ formatDecimal(getPieceQtyReserved(data), 2) }}</span>
      </template>

      <template #pieceQtyAvailableTemplate="{ data }">
        <span>{{ formatDecimal(getPieceQtyAvailable(data), 2) }}</span>
      </template>

      <template #locationTemplate="{ data }">
        <LocationSummary :item="data" />
      </template>

      <template #quickPriceTotalTemplate="{ data }">
        <span>{{ formatMoney2(data.quickPriceTotal) }}</span>
      </template>

      <template #quickPriceTemplate="{ data }">
        <div v-if="data.quickPrice !== null && data.quickPrice !== undefined" class="quick-price-cell">
          <span class="quick-price-value">{{ formatMoney2(data.quickPrice) }}</span>
          <span class="quick-price-meta">{{ quickPriceMeta(data) }}</span>
          <span v-if="isQuickPriceStale(data.quickPriceDate)" class="tag-chip tag-chip--stale">
            {{ $t('view.stock.product.quickPrice.staleDays', { days: getQuickPriceAgeDays(data.quickPriceDate) }) }}
          </span>
        </div>
        <span v-else>—</span>
      </template>

      <template #hasNormalAppraisalTemplate="{ data }">
        <span
          class="tag-chip"
          :class="data.hasNormalAppraisal ? 'tag-chip--ok' : 'tag-chip--none'"
        >
          {{ data.hasNormalAppraisal ? $t('view.stock.product.quickPrice.appraisedYes') : $t('view.stock.product.quickPrice.appraisedNo') }}
        </span>
      </template>

      <template #tagTemplate="{ data }">
        <template v-if="tagBadge(data).kind !== 'none'">
          <router-link
            v-if="tagBadge(data).kind !== 'bound' && canBindTag"
            :to="bindLocation(data.stockNumber, data.productCode)"
            class="tag-chip tag-chip--link"
            :class="`tag-chip--${tagBadge(data).kind}`"
            :title="$t('view.stock.product.tag.goBindTitle', { stockNumber: data.stockNumber })"
          >
            <i class="bi" :class="tagIcon(data)" aria-hidden="true"></i>{{ tagBadgeText(data) }}
          </router-link>
          <span v-else class="tag-chip" :class="`tag-chip--${tagBadge(data).kind}`">
            <i class="bi" :class="tagIcon(data)" aria-hidden="true"></i>{{ tagBadgeText(data) }}
          </span>
        </template>
        <span v-else>—</span>
      </template>

      <template #expansion="slotProps">
        <div>
          <dataExpand :modelForm="slotProps"></dataExpand>
        </div>
      </template>
    </BaseDataTable>

    <update :isShow="isShow.isUpdate" :modelStock="modelStock" @closeModal="onCloseModal"></update>
  </div>
</template>

<script>
import imagePreview from '@/components/prime-vue/ImagePreview.vue'
import BaseDataTable from '@/components/prime-vue/DataTableWithPaging.vue'
import BarcodeButtonGeneric from '@/components/generic/BarcodeButtonGeneric.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import LocationSummary from '@/components/stock/location-summary.vue'
import dataTablePaging from '@/composables/useDataTablePaging.js'
import { formatDecimal } from '@/services/utils/decimal.js'
import { getPieceQty, getPieceQtyReserved, getPieceQtyAvailable } from '@/services/utils/stock-piece-qty.js'
import { mergeBalanceIntoItems } from '@/composables/useStockBalanceMerge.js'
import { formatDate } from '@/services/utils/dayjs.js'
import { stripStockNumberDash } from '@/services/helper/stock-number.js'
import { hasRfidBindAccess, hasRfidViewAccess } from '@/services/permission/stock-rfid-access.js'
import { bindLocation, tagBadgeState } from '../stock-tag-logic.js'
import { formatWoText } from '@/views/stock/price-review/price-review-helpers.js'
import {
  formatMoney2,
  formatPlainNumber,
  getQuickPriceAgeDays,
  isQuickPriceStale
} from '@/services/helper/quick-price.js'

import { usrStockProductApiStore } from '@/stores/modules/api/stock/product-api.js'
import { useStockBalanceApiStore } from '@/stores/modules/api/stock/stock-balance-api.js'
import { useStockLocationApiStore } from '@/stores/modules/api/stock/stock-location-api.js'

import { warning } from '@/services/alert/sweetAlerts.js'
import { shouldShowWoExactHint } from '@/services/helper/stock/stock-search.js'
import dataExpand from './data-expand-view.vue'
import update from '../modal/update-view.vue'

const interfaceShow = {
  isUpdate: false
}

export default {
  mixins: [dataTablePaging],

  components: {
    BaseDataTable,
    imagePreview,
    BarcodeButtonGeneric,
    ButtonGeneric,
    LocationSummary,
    dataExpand,
    update
  },

  setup() {
    const productStore = usrStockProductApiStore()
    const balanceStore = useStockBalanceApiStore()
    const locationStore = useStockLocationApiStore()
    return { productStore, balanceStore, locationStore }
  },

  props: {
    modelForm: {
      type: Object,
      default: () => ({}),
      required: true
    },
    modelFormExport: {
      type: Object,
      default: () => ({}),
      required: true
    }
  },

  computed: {
    form() {
      return this.modelForm || {}
    },
    canViewTag() {
      return hasRfidViewAccess()
    },
    canBindTag() {
      return hasRfidBindAccess()
    },
    columns() {
      return [
        {
          field: 'action',
          header: '',
          minWidth: '90px',
          sortable: false,
          align: 'center',
          bodyTemplate: 'actionTemplate'
        },
        {
          field: 'image',
          header: '',
          minWidth: '50px',
          sortable: false,
          align: 'center'
        },
        {
          field: 'stockNumber',
          header: this.$t('view.stock.product.stockNumberNew'),
          sortable: true,
          minWidth: '180px'
        },
        {
          field: 'stockNumberOrigin',
          header: this.$t('view.stock.product.stockNumberOld'),
          sortable: true,
          minWidth: '180px'
        },
        ...(this.canViewTag
          ? [
              {
                field: 'tag',
                header: this.$t('view.stock.product.tag.column'),
                sortable: false,
                minWidth: '150px',
                align: 'center',
                bodyTemplate: 'tagTemplate'
              }
            ]
          : []),
        {
          field: 'productNumber',
          header: this.$t('view.stock.product.productNumber'),
          sortable: true,
          minWidth: '150px'
        },
        {
          field: 'mold',
          header: this.$t('view.stock.product.mold'),
          sortable: true,
          minWidth: '150px'
        },
        {
          field: 'productNameEn',
          header: this.$t('view.stock.product.productNameEn'),
          sortable: true,
          minWidth: '150px'
        },
        {
          field: 'productNameTh',
          header: this.$t('view.stock.product.productNameTh'),
          sortable: true,
          minWidth: '150px'
        },
        {
          field: 'productTypeName',
          header: this.$t('view.stock.product.productType'),
          sortable: true,
          minWidth: '150px'
        },
        {
          field: 'size',
          header: this.$t('view.stock.product.size'),
          sortable: true,
          minWidth: '150px'
        },
        {
          field: 'productionType',
          header: this.$t('view.stock.product.goldColor'),
          sortable: true,
          minWidth: '150px'
        },
        {
          field: 'productionTypeSize',
          header: this.$t('view.stock.product.goldType'),
          sortable: true,
          minWidth: '150px'
        },
        {
          field: 'woText',
          header: this.$t('view.stock.product.wo'),
          sortable: true,
          minWidth: '150px'
        },
        {
          field: 'location',
          header: this.$t('view.stock.product.locationHeader'),
          sortable: true,
          minWidth: '150px',
          bodyTemplate: 'locationTemplate'
        },
        {
          field: 'qty',
          header: this.$t('view.stock.product.qtyOnHand'),
          sortable: false,
          minWidth: '100px',
          align: 'right',
          bodyTemplate: 'pieceQtyTemplate'
        },
        {
          field: 'qtyReserved',
          header: this.$t('view.stock.product.qtyReserved'),
          sortable: false,
          minWidth: '100px',
          align: 'right',
          bodyTemplate: 'pieceQtyReservedTemplate'
        },
        {
          field: 'qtyAvailable',
          header: this.$t('view.stock.product.qtyAvailable'),
          sortable: false,
          minWidth: '100px',
          align: 'right',
          bodyTemplate: 'pieceQtyAvailableTemplate'
        },
        {
          field: 'productPrice',
          header: this.$t('common.field.price'),
          sortable: true,
          minWidth: '150px',
          format: 'decimal2'
        },
        {
          field: 'quickPrice',
          header: this.$t('view.stock.product.quickPrice.colQuickPrice'),
          sortable: false,
          minWidth: '200px',
          align: 'right'
        },
        {
          field: 'quickPriceTotal',
          header: this.$t('view.stock.product.quickPrice.colTotalPriceQuick'),
          sortable: false,
          minWidth: '150px',
          align: 'right'
        },
        {
          field: 'hasNormalAppraisal',
          header: this.$t('view.stock.product.quickPrice.normalAppraisal'),
          sortable: false,
          minWidth: '110px',
          align: 'center'
        },
        {
          field: 'createBy',
          header: this.$t('view.stock.product.receiver'),
          sortable: true,
          minWidth: '150px'
        },
        {
          field: 'remark',
          header: this.$t('common.field.remark'),
          sortable: true,
          minWidth: '150px'
        }
      ]
    }
  },

  watch: {
    async modelForm() {
      this.resetPaging()
    },
    async modelFormExport() {
      await this.fetchDataExport()
    }
  },

  data() {
    return {
      isShow: { ...interfaceShow },
      modelStock: {},

      type: 'STOCK-PRODUCT'
    }
  },

  methods: {
    getWoText(data) {
      return formatWoText(data) || '-'
    },

    stripStockNumberDash,
    bindLocation,

    tagIcon(data) {
      const { kind } = tagBadgeState(data)
      if (kind === 'bound') return 'bi-check-circle'
      return kind === 'partial' ? 'bi-dash-circle' : 'bi-link-45deg'
    },

    tagBadge(data) {
      return tagBadgeState(data)
    },

    tagBadgeText(data) {
      const { kind, bound, total } = tagBadgeState(data)
      return this.$t(`view.stock.product.tag.badge${kind === 'bound' ? 'Bound' : kind === 'partial' ? 'Partial' : 'Unbound'}`, { bound, total })
    },

    formatDecimal,
    getPieceQty,
    getPieceQtyReserved,
    getPieceQtyAvailable,
    formatMoney2,
    getQuickPriceAgeDays,
    isQuickPriceStale,

    quickPriceMeta(data) {
      const date = data.quickPriceDate ? formatDate(data.quickPriceDate) : ''
      const gold = this.$t('view.stock.product.quickPrice.saleGoldPerGram', {
        price: formatPlainNumber(data.quickPriceSaleGoldPrice ?? data.quickPriceGoldPrice)
      })
      return date ? `${date} · ${gold}` : gold
    },

    onCloseModal(action) {
      this.isShow = { ...interfaceShow }
      this.modelStock = {}

      if (action === 'fetch') {
        this.fetchData()
      }
    },
    getDetailHref(val) {
      return this.$router.resolve({ name: 'stock-product-detail', params: { stockNumber: val.stockNumber } }).href
    },
    onUpdate(val) {
      this.modelStock = val
      this.isShow.isUpdate = true
    },

    async fetchData() {
      const res = await this.productStore.fetchDataSearch({
        skip: this.skip,
        take: this.take,
        sort: this.sort,
        formValue: this.form,
        // โหมดอ่านแท็กยิงซ้ำระหว่างอ่าน — ไม่บังจอด้วย loading overlay
        skipLoading: !!this.form.pieces
      })
      if (shouldShowWoExactHint(this.form, res)) {
        warning(this.$t('view.stock.printBarcode.woNotFoundHint'), this.$t('alert.alertTitle.warning'))
      }
      await this.mergeBalanceIntoItems()
    },

    async mergeBalanceIntoItems() {
      const items = this.productStore.dataSearch?.data || []
      await mergeBalanceIntoItems(items, { balanceStore: this.balanceStore, locationStore: this.locationStore })
    },

    async fetchDataExport() {
      //console.log('fetchDataExport')
      await this.productStore.fetchDataSearchReceiptExport({
        sort: this.sort,
        formValue: this.form
      })
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-data-table';

.base-data-table {
  :deep(.p-datatable) {
    z-index: 0 !important;
  }

  // แถวขยาย: td ต้อง overflow visible — ไม่งั้น position: sticky ของ .expand-container
  // ไป "ติด" กับ td (ancestor ที่ overflow hidden) แทน .p-datatable-wrapper ที่เป็นตัวเลื่อนจริง
  :deep(.p-datatable-row-expansion > td) {
    overflow: visible;
  }
}

.stock-number-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-sm);
}

.view-link {
  background-color: var(--base-font-color);
  color: var(--on-inverse);
  text-decoration: none;

  &:hover {
    color: var(--on-inverse);
    filter: brightness(0.92);
  }
}

.quick-price-cell {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--sp-xs);
}

.quick-price-value {
  font-weight: 700;
}

.quick-price-meta {
  font-size: var(--fs-sm);
  color: var(--base-sub-color);
}

.tag-chip {
  display: inline-flex;
  padding: 0 var(--sp-sm);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  font-size: var(--fs-sm);
  line-height: var(--lh-md);
  white-space: nowrap;

  &--ok {
    border-color: var(--base-green);
    color: var(--base-green);
  }

  &--none {
    color: var(--base-sub-color);
  }

  &--stale {
    border-color: var(--base-warning);
    color: var(--base-sub-color);
  }

  &--bound,
  &--partial,
  &--unbound {
    gap: var(--sp-xs);
    align-items: center;
    font-size: var(--fs-sm);
  }

  &--bound {
    border-color: var(--base-green);
    color: var(--base-green);
  }

  &--partial {
    border-color: var(--base-warning);
    color: var(--base-font-color);
  }

  &--unbound {
    color: var(--base-sub-color);
  }

  &--link {
    gap: var(--sp-xs);
    align-items: center;
    text-decoration: none;

    &:hover {
      border-color: var(--base-font-color);
      color: var(--base-font-color);
    }
  }
}
</style>
