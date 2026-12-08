<template>
  <div class="mobile-stock-product-view">
    <div class="mobile-container mobile-mt-1">
      <search-bar
        v-model="filterForm.stockNumber"
        :activeFilterCount="activeFilterCount"
        @search="resetAndFetch"
        @open-filter="isFilterOpen = true"
      />
    </div>

    <div class="mobile-container mobile-mt-2">
      <div v-if="items.length > 0" class="card-list">
        <stock-card
          v-for="item in items"
          :key="item.stockNumber"
          :item="item"
          @click="goDetail(item)"
        />

        <button v-if="hasMore" type="button" class="mobile-btn mobile-btn-outline mobile-mt-2" @click="loadMore">
          <i class="bi bi-arrow-down-circle"></i>
          {{ $t('view.mobile.stockProduct.loadMore') }}
        </button>
      </div>

      <div v-else class="mobile-empty-state">
        <i class="bi bi-box-seam"></i>
        <div class="empty-title">{{ $t('view.mobile.stockProduct.empty') }}</div>
      </div>
    </div>

    <filter-sheet
      :isShow="isFilterOpen"
      :modelForm="filterForm"
      @close="isFilterOpen = false"
      @apply="onApplyFilter"
      @clear="onClearFilter"
    />
  </div>
</template>

<script>
import { usrStockProductApiStore } from '@/stores/modules/api/stock/product-api.js'
import { useStockBalanceApiStore } from '@/stores/modules/api/stock/stock-balance-api.js'
import { useStockLocationApiStore } from '@/stores/modules/api/stock/stock-location-api.js'
import { useMasterApiStore } from '@/stores/modules/api/master-store.js'

import searchBar from './components/search-bar.vue'
import filterSheet from './components/filter-sheet.vue'
import stockCard from './components/stock-card.vue'
import { warning } from '@/services/alert/sweetAlerts.js'
import { createStockSearchForm, countActiveFilters, shouldShowWoExactHint } from '@/services/helper/stock/stock-search.js'
import { normalizeStockNumber } from '@/services/helper/stock-number.js'

const FILTER_KEYS = [
  'stockNumberOrigin',
  'productNumber',
  'locationCodes',
  'receiptType',
  'mold',
  'productNameEn',
  'productNameTh',
  'woText',
  'size',
  'productType',
  'gold',
  'goldSize',
  'hasCostDetail',
  'pieceStatus'
]

export default {
  name: 'MobileStockProductIndex',

  components: {
    searchBar,
    filterSheet,
    stockCard
  },

  setup() {
    const productStore = usrStockProductApiStore()
    const balanceStore = useStockBalanceApiStore()
    const locationStore = useStockLocationApiStore()
    const masterStore = useMasterApiStore()
    return { productStore, balanceStore, locationStore, masterStore }
  },

  data() {
    return {
      filterForm: createStockSearchForm(),
      items: [],
      total: 0,
      skip: 0,
      take: 20,
      hasMore: false,
      isFilterOpen: false
    }
  },

  computed: {
    activeFilterCount() {
      return countActiveFilters(this.filterForm, FILTER_KEYS)
    }
  },

  async created() {
    await this.masterStore.fetchGold()
    await this.masterStore.fetchGoldSize()
    await this.masterStore.fetchProductType()
    await this.locationStore.fetchAllForMap()
    this.fetchData()
  },

  methods: {
    async fetchData(append = false) {
      const searchRes = await this.productStore.fetchDataSearch({
        skip: this.skip,
        take: this.take,
        sort: [],
        formValue: this.filterForm
      })

      if (!append && shouldShowWoExactHint(this.filterForm, searchRes)) {
        warning(this.$t('view.stock.printBarcode.woNotFoundHint'), this.$t('alert.alertTitle.warning'))
      }

      const res = this.productStore.dataSearch || {}
      const data = res.data || []
      await this.mergeBalanceIntoItems(data)

      if (append) {
        this.items.push(...data)
      } else {
        this.items = data
      }
      this.total = res.total || 0
      this.hasMore = this.items.length < this.total
    },

    async mergeBalanceIntoItems(items) {
      const stockNumbers = items.map((i) => i.stockNumber).filter(Boolean)
      if (!stockNumbers.length) return

      let nameMap = {}
      try {
        const allLocs = await this.locationStore.fetchAllForMap()
        for (const loc of allLocs) {
          nameMap[loc.code] = `${loc.code} — ${loc.nameTh}`
        }
      } catch {
        // fallback: use code as name
      }

      const map = await this.balanceStore.fetchByStockNumbers(stockNumbers)
      for (const item of items) {
        const b = map[normalizeStockNumber(item.stockNumber)]
        // ยอดนี้เป็นยอดรวมทั้ง SKU (ทุกล็อต ทุกคลัง) — ห้ามเขียนทับ item.qty/qtyReserved/qtyAvailable
        // ของ piece เอง (มาจาก StockProduct/List อยู่แล้ว) ใช้ prefix sku ชัดเจน
        item.skuQtyOnHand = b?.qtyOnHand ?? null
        item.skuQtyReserved = b?.qtyReserved ?? null
        item.skuQtyAvailable = b?.qtyAvailable ?? null
        if (b?.rows) {
          item.slocBalances = b.rows.map((row) => ({
            ...row,
            location: nameMap[row.locationCode] || row.locationCode
          }))
        } else {
          item.slocBalances = []
        }
      }
    },

    resetAndFetch() {
      this.skip = 0
      this.fetchData()
    },

    loadMore() {
      this.skip += this.take
      this.fetchData(true)
    },

    onApplyFilter(newForm) {
      this.filterForm = { ...newForm }
      this.resetAndFetch()
    },

    onClearFilter() {
      const quickSearch = this.filterForm.stockNumber
      this.filterForm = createStockSearchForm({ stockNumber: quickSearch })
      this.resetAndFetch()
    },

    goDetail(item) {
      this.$router.push({ name: 'mobile-stock-product-detail', params: { stockNumber: item.stockNumber } })
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/responsive-style/mobile';

.mobile-stock-product-view {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: calc(80px + env(safe-area-inset-bottom, 0px));
}

.card-list {
  display: flex;
  flex-direction: column;
  gap: var(--sp-md);
}
</style>
