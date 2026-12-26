<template>
  <modal :showModal="isShow" @closeModal="onClose" width="1100px">
    <template #title>
      <span class="title-text-lg px-3 pt-3 d-block">{{ $t('view.stock.convert.picker.title') }}</span>
    </template>
    <template #content>
      <div>
        <form class="mb-3" @submit.prevent="onSearch">
          <StockSearchFields v-model="form" :fields="searchFields" />
          <div class="btn-submit-container-no-line">
            <ButtonGeneric variant="green" icon="bi-search" type="submit" :title="$t('common.btn.search')" />
            <ButtonGeneric
              variant="dark"
              icon="bi-x-circle"
              class="ml-2"
              :title="$t('common.btn.clear')"
              @click="onClear"
            />
          </div>
        </form>

        <div class="mb-2">
          <span class="found-count">{{ $t('view.stock.convert.picker.foundCount', { count: total }) }}</span>
        </div>

        <div class="picker-table-container">
          <BaseDataTable
            :key="tableKey"
            :first="skip"
            :items="dataList"
            :totalRecords="total"
            :columns="columns"
            :perPage="take"
            dataKey="stockNumber"
            :selectionMode="true"
            selectionType="multiple"
            :itemsSelection="selectedItems"
            scrollHeight="360px"
            @update:itemsSelection="selectedItems = $event"
            @page="handlePageChange"
            @sort="handleSortChange"
          >
            <template #productPriceTemplate="{ data }">
              <div class="text-right">{{ formatDecimal(data.productPrice, 2) }}</div>
            </template>
          </BaseDataTable>
        </div>

        <div class="d-flex justify-content-between align-items-center mt-3">
          <span class="selected-count">{{ selectedItems.length }} / {{ total }}</span>
          <ButtonGeneric
            variant="main"
            icon="bi-plus-circle"
            :label="$t('view.stock.convert.picker.addSelected')"
            :disabled="!selectedItems.length"
            @click="onAddSelected"
          />
        </div>
      </div>
    </template>
  </modal>
</template>

<script>
import { defineAsyncComponent } from 'vue'
import api from '@/axios/axios-helper.js'
import { warning } from '@/services/alert/sweetAlerts.js'
import { formatDecimal } from '@/services/utils/decimal.js'
import { buildSearchParam } from '@/stores/modules/api/stock/product-api.js'
import { createStockSearchForm, shouldShowWoExactHint } from '@/services/helper/stock/stock-search.js'
import { toApiSort, withTieBreakers } from '@/services/utils/table-sort.js'

import BaseDataTable from '@/components/prime-vue/DataTableWithPaging.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import StockSearchFields from '@/components/stock/stock-search/StockSearchFields.vue'

const modal = defineAsyncComponent(() => import('@/components/modal/modal-view.vue'))

const SORT_TIE_BREAKERS = [
  { field: 'stockNumber', dir: 'asc' },
  { field: 'productCode', dir: 'asc' }
]

export default {
  name: 'StockConvertSourcePickerModal',

  components: {
    modal,
    BaseDataTable,
    ButtonGeneric,
    StockSearchFields
  },

  props: {
    isShow: {
      type: Boolean,
      default: false
    },
    // เลขที่ผลิตที่ถูกเลือกเป็นชิ้นต้นทางไปแล้ว — กันเลือกซ้ำ
    excludeStockNumbers: {
      type: Array,
      default: () => []
    }
  },

  emits: ['closeModal', 'confirm'],

  data() {
    return {
      form: createStockSearchForm(),
      searchFields: ['stockNumber', 'stockNumberOrigin', 'productNumber', 'woText', 'locationCodes', 'keyword'],
      dataList: [],
      total: 0,
      take: 20,
      skip: 0,
      sort: [],
      tableKey: 0,
      selectedItems: []
    }
  },

  computed: {
    columns() {
      return [
        { field: 'stockNumber', header: this.$t('view.stock.convert.picker.stockNumber'), minWidth: '130px' },
        { field: 'stockNumberOrigin', header: this.$t('view.stock.convert.picker.stockNumberOrigin'), minWidth: '120px' },
        { field: 'productNumber', header: this.$t('view.stock.convert.picker.productNumber'), minWidth: '130px' },
        { field: 'productNameEn', header: this.$t('view.stock.convert.productNameEn'), minWidth: '160px' },
        { field: 'productTypeName', header: this.$t('view.stock.convert.productType'), minWidth: '110px' },
        { field: 'location', header: this.$t('view.stock.convert.picker.location'), minWidth: '100px' },
        { field: 'productPrice', header: this.$t('view.stock.convert.picker.colCost'), minWidth: '110px' }
      ]
    }
  },

  watch: {
    isShow(val) {
      if (val) {
        this.form = createStockSearchForm()
        this.selectedItems = []
        this.skip = 0
        this.sort = []
        // remount ตารางเพื่อล้างลูกศรเรียงที่ค้างจากครั้งก่อน
        this.tableKey++
        this.fetchList()
      }
    }
  },

  methods: {
    formatDecimal,

    async fetchList() {
      const param = {
        take: this.take,
        skip: this.skip,
        sort: withTieBreakers(this.sort, SORT_TIE_BREAKERS),
        search: buildSearchParam({ ...this.form, pieceStatus: 'IN_STOCK' })
      }
      const res = await api.jewelry.post('StockProduct/List', param)
      const exclude = new Set(this.excludeStockNumbers || [])
      this.dataList = (res?.data || []).filter((item) => !exclude.has(item.stockNumber))
      this.total = res?.total || 0
      if (shouldShowWoExactHint(this.form, res)) {
        warning(this.$t('view.stock.printBarcode.woNotFoundHint'), this.$t('alert.alertTitle.warning'))
      }
    },

    onSearch() {
      this.skip = 0
      this.fetchList()
    },

    onClear() {
      this.form = createStockSearchForm()
      this.skip = 0
      this.fetchList()
    },

    handlePageChange(e) {
      this.skip = e.first
      this.take = e.rows
      this.fetchList()
    },

    handleSortChange(e) {
      this.sort = toApiSort(e.multiSortMeta)
      this.take = e.rows
      this.skip = 0
      this.fetchList()
    },

    onAddSelected() {
      if (!this.selectedItems.length) {
        warning(this.$t('view.stock.convert.picker.noSelection'))
        return
      }
      this.$emit('confirm', this.selectedItems)
      this.selectedItems = []
      this.onClose()
    },

    onClose() {
      this.$emit('closeModal')
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';
@import '@/assets/scss/custom-style/standard-search-bar';
@import '@/assets/scss/responsive-style/web';

.picker-table-container {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background-color: var(--color-card-bg);
}

.found-count,
.selected-count {
  font-weight: 700;
  color: var(--base-font-color);
}

.text-right {
  text-align: right;
}
</style>
