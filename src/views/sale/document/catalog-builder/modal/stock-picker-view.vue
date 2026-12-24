<template>
  <modal :showModal="isShow" @closeModal="$emit('closeModal')" width="1100px">
    <template #title>
      <span class="title-text-lg px-3 pt-3 d-block">{{ $t('view.sale.document.stockPickerTitle') }}</span>
    </template>
    <template #content>
      <div>
        <form class="mb-3" @submit.prevent="onSearch">
          <StockSearchFields v-model="form" :fields="searchFields" />
          <div class="btn-submit-container-no-line">
            <ButtonGeneric variant="green" icon="bi-search" type="submit" :label="$t('common.btn.search')" />
            <ButtonGeneric
              variant="dark"
              icon="bi-x-circle"
              class="ml-2"
              :label="$t('common.btn.clear')"
              @click="onClear"
            />
          </div>
        </form>

        <BaseDataTable
          :key="tableKey"
          :first="currentSkip"
          :items="dataList"
          :totalRecords="total"
          :columns="columns"
          :perPage="pageSize"
          :paginator="true"
          dataKey="stockNumber"
          scrollHeight="400px"
          @page="onPageChange"
          @sort="handleSortChange"
        >
          <template #actionTemplate="{ data }">
            <ButtonGeneric
              variant="main"
              icon="bi-plus-circle"
              :label="$t('common.btn.select')"
              @click="onSelect(data)"
            />
          </template>
        </BaseDataTable>
      </div>
    </template>
  </modal>
</template>

<script>
import { defineAsyncComponent } from 'vue'
import BaseDataTable from '@/components/prime-vue/DataTableWithPaging.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import StockSearchFields from '@/components/stock/stock-search/StockSearchFields.vue'
import { usrStockProductApiStore } from '@/stores/modules/api/stock/product-api.js'
import { createStockSearchForm } from '@/services/helper/stock/stock-search.js'
import { toApiSort, withTieBreakers } from '@/services/utils/table-sort.js'

const modal = defineAsyncComponent(() => import('@/components/modal/modal-view.vue'))

const SORT_TIE_BREAKERS = [
  { field: 'stockNumber', dir: 'asc' },
  { field: 'productCode', dir: 'asc' }
]

export default {
  name: 'StockPickerView',

  components: { modal, BaseDataTable, ButtonGeneric, StockSearchFields },

  props: {
    isShow: {
      type: Boolean,
      default: false
    }
  },

  emits: ['closeModal', 'select'],

  setup() {
    const productStore = usrStockProductApiStore()
    return { productStore }
  },

  data() {
    return {
      form: createStockSearchForm(),
      searchFields: ['productNumber', 'mold', 'productNameEn', 'productNameTh', 'productType'],
      dataList: [],
      total: 0,
      pageSize: 10,
      currentSkip: 0,
      sort: [],
      tableKey: 0
    }
  },

  computed: {
    columns() {
      return [
        { field: 'action', header: '', width: '90px', sortable: false },
        { field: 'productNumber', header: this.$t('view.sale.document.productNumber'), minWidth: '120px' },
        { field: 'productNameEn', header: this.$t('view.sale.document.productNameEn'), minWidth: '180px' },
        { field: 'productNameTh', header: this.$t('view.sale.document.productNameTh'), minWidth: '180px' },
        { field: 'productTypeName', header: this.$t('view.sale.document.productType'), minWidth: '120px' },
        { field: 'productionType', header: this.$t('view.sale.document.goldColor'), minWidth: '100px' }
      ]
    }
  },

  watch: {
    isShow(val) {
      if (val) {
        this.sort = []
        // remount ตารางเพื่อล้างลูกศรเรียงที่ค้างจากครั้งก่อน
        this.tableKey++
        this.onSearch()
      }
    }
  },

  methods: {
    async onSearch() {
      this.currentSkip = 0
      await this.fetchList()
    },

    onClear() {
      this.form = createStockSearchForm()
      this.onSearch()
    },

    async fetchList() {
      const res = await this.productStore.fetchDataSearch({
        take: this.pageSize,
        skip: this.currentSkip,
        sort: withTieBreakers(this.sort, SORT_TIE_BREAKERS),
        formValue: this.form
      })
      if (res) {
        this.dataList = res.data || []
        this.total = res.total || 0
      } else {
        this.dataList = []
        this.total = 0
      }
    },

    onPageChange({ first, rows }) {
      this.currentSkip = first
      this.pageSize = rows
      this.fetchList()
    },

    handleSortChange({ rows, multiSortMeta }) {
      this.sort = toApiSort(multiSortMeta)
      this.pageSize = rows
      this.currentSkip = 0
      this.fetchList()
    },

    onSelect(data) {
      const materials = data.materials || []
      const goldMat = materials.find((m) => m.materialType === 'Gold' || m.materialType === 'gold')
      const diamondMat = materials.find((m) => m.materialType === 'Diamond' || m.materialType === 'diamond')

      const goldWeight = goldMat?.weight ?? data.goldWeight ?? null
      const goldColor = data.productionType || 'GOLD'
      const karat = data.karat || '18K'
      const productType = data.productTypeName || data.productType || 'RING'

      let descLine1 = ''
      const parts = [karat, goldColor.toUpperCase(), productType.toUpperCase()]
      if (goldWeight) parts.push(`${goldWeight} G`)
      descLine1 = parts.join(' ')

      let descLine2 = ''
      if (diamondMat) {
        const pcs = diamondMat.quantity || diamondMat.pcs || ''
        const carat = diamondMat.carat || diamondMat.weight || ''
        if (pcs || carat) {
          descLine2 = `${pcs ? pcs + 'PCS ' : ''}DIAMOND${carat ? ' ' + carat + ' CT' : ''}`
        }
      }

      this.$emit('select', {
        productNumber: data.productNumber,
        descriptionLine1: descLine1,
        descriptionLine2: descLine2,
        stockData: data
      })
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';
@import '@/assets/scss/custom-style/standard-search-bar';
@import '@/assets/scss/responsive-style/web';
</style>
