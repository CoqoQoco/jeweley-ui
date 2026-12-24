<template>
  <modal :showModal="isShow" @closeModal="onClose" width="1200px">
    <template #title>
      <span class="title-text-lg px-3 pt-3 d-block">{{ $t('view.sale.exportShipment.stockPicker.title') }}</span>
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

        <div class="d-flex justify-content-between align-items-center mb-2">
          <span class="found-count">{{ $t('view.sale.exportShipment.stockPicker.foundCount', { count: total }) }}</span>
          <ButtonGeneric
            variant="main"
            icon="bi-collection"
            :label="$t('view.sale.exportShipment.stockPicker.addAllByFilter')"
            :disabled="total === 0"
            @click="onAddAllByFilter"
          />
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
          />
        </div>

        <div class="d-flex justify-content-between align-items-center mt-3">
          <span class="selected-count">{{ selectedItems.length }} / {{ total }}</span>
          <ButtonGeneric
            variant="main"
            icon="bi-plus-circle"
            :label="$t('view.sale.exportShipment.stockPicker.addSelected')"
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
import { warning, success } from '@/services/alert/sweetAlerts.js'
import { confirmThenSubmit } from '@/composables/useConfirmSubmit.js'
import { useExportShipmentStore } from '@/stores/modules/api/sale/export-shipment-store.js'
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

const SEARCH_FIELDS = [
  'stockNumber',
  'stockNumberOrigin',
  'productNumber',
  'productNameEn',
  'productNameTh',
  'woText',
  'productType',
  'gold',
  'goldSize',
  'locationCodes',
  'receiptNumber',
  'keyword'
]

export default {
  name: 'ExportShipmentStockPickerView',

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
    running: {
      type: [String, Number],
      default: null
    }
  },

  emits: ['closeModal', 'added'],

  setup() {
    const exportShipmentStore = useExportShipmentStore()
    return { exportShipmentStore }
  },

  data() {
    return {
      form: createStockSearchForm(),
      searchFields: SEARCH_FIELDS,
      dataList: [],
      total: 0,
      take: 20,
      skip: 0,
      sort: [],
      tableKey: 0,
      selectedItems: [],
      lastSearch: null
    }
  },

  computed: {
    columns() {
      return [
        { field: 'stockNumber', header: this.$t('view.sale.exportShipment.stockPicker.stockNumber'), minWidth: '130px' },
        { field: 'stockNumberOrigin', header: this.$t('view.sale.exportShipment.stockPicker.stockNumberOrigin'), minWidth: '120px' },
        { field: 'productNumber', header: this.$t('view.sale.exportShipment.stockPicker.productNumber'), minWidth: '130px' },
        { field: 'productNameEn', header: this.$t('view.sale.exportShipment.stockPicker.productNameEn'), minWidth: '160px' },
        { field: 'productTypeName', header: this.$t('view.sale.exportShipment.stockPicker.productType'), minWidth: '110px' },
        { field: 'productionType', header: this.$t('view.sale.exportShipment.stockPicker.goldColor'), minWidth: '90px' },
        { field: 'productionTypeSize', header: this.$t('view.sale.exportShipment.stockPicker.karat'), minWidth: '90px' },
        { field: 'location', header: this.$t('view.sale.exportShipment.stockPicker.location'), minWidth: '100px' }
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
    buildSearch() {
      return JSON.parse(JSON.stringify(buildSearchParam({ ...this.form, pieceStatus: 'IN_STOCK' })))
    },

    buildLegacyFilter(search) {
      return {
        locationCodes: search.locationCodes || [],
        productType: search.productType || [],
        productionType: search.gold || [],
        productionTypeSize: search.goldSize || [],
        receiptNumber: search.receiptNumber || null,
        keyword: search.keyword || null,
        stockNumberOrigin: search.stockNumberOrigin || null
      }
    },

    async fetchList() {
      const param = {
        take: this.take,
        skip: this.skip,
        sort: withTieBreakers(this.sort, SORT_TIE_BREAKERS),
        search: this.buildSearch()
      }
      const res = await api.jewelry.post('StockProduct/List', param)
      this.dataList = res?.data || []
      this.total = res?.total || 0
      this.lastSearch = param.search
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

    async onAddSelected() {
      if (!this.selectedItems.length) {
        warning(this.$t('view.sale.exportShipment.stockPicker.noSelection'))
        return
      }

      const stockNumbers = this.selectedItems.map((it) => it.stockNumber)
      const res = await this.exportShipmentStore.addItems({ running: this.running, stockNumbers, filter: null })
      if (res) {
        success(this.$t('view.sale.exportShipment.addSelectedSuccess'))
        this.$emit('added', res.items || [])
        this.selectedItems = []
        this.onClose()
      }
    },

    onAddAllByFilter() {
      confirmThenSubmit(
        this.$t('view.sale.exportShipment.stockPicker.confirmAddAllMsg', { count: this.total }),
        this.$t('view.sale.exportShipment.stockPicker.confirmAddAllTitle'),
        async () => {
          const search = this.lastSearch || this.buildSearch()
          const res = await this.exportShipmentStore.addItems({
            running: this.running,
            stockNumbers: [],
            search,
            filter: this.buildLegacyFilter(search)
          })
          if (res) {
            success(this.$t('view.sale.exportShipment.addAllSuccess', { count: res.added ?? 0 }))
            this.$emit('added', res.items || [])
            this.onClose()
          }
        }
      )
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
</style>
