<template>
  <modal :showModal="isShow" @closeModal="$emit('closeModal')" width="1000px">
    <template #title>
      <span class="title-text-lg">
        <i class="bi bi-search mr-2"></i>{{ $t('view.sale.stockBasket.searchProducts') }}
      </span>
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

        <!-- Results Table -->
        <BaseDataTable
          :items="stockData.data"
          :totalRecords="stockData.total"
          :first="skip"
          :columns="columns"
          :perPage="take"
          :scrollHeight="'350px'"
          @page="handlePageChange"
          @sort="handleSortChange"
        >
          <template #actionTemplate="{ data }">
            <ButtonGeneric
              variant="green"
              icon="bi-plus-circle"
              :label="$t('common.btn.add')"
              @click="onSelectStock(data)"
            />
          </template>
        </BaseDataTable>

        <div class="d-flex justify-content-end mt-3">
          <ButtonGeneric
            variant="outline"
            icon="bi-x-circle"
            :label="$t('common.btn.close')"
            @click="$emit('closeModal')"
          />
        </div>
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
import { warning } from '@/services/alert/sweetAlerts.js'
import { createStockSearchForm, shouldShowWoExactHint } from '@/services/helper/stock/stock-search.js'

const modal = defineAsyncComponent(() => import('@/components/modal/modal-view.vue'))

export default {
  name: 'StockSearchModal',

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
    }
  },

  emits: ['closeModal', 'stockSelected'],

  setup() {
    const stockStore = usrStockProductApiStore()
    return { stockStore }
  },

  data() {
    return {
      form: createStockSearchForm(),
      searchFields: [
        'stockNumber',
        'stockNumberOrigin',
        'productNumber',
        'productNameTh',
        'productNameEn',
        'woText',
        'productType',
        'goldSize'
      ],
      stockData: { data: [], total: 0 },
      take: 10,
      skip: 0,
      sort: []
    }
  },

  computed: {
    columns() {
      return [
        { field: 'action', header: '', width: '100px', sortable: false },
        { field: 'stockNumber', header: 'Stock Number', minWidth: '140px', sortable: true },
        { field: 'productNameTh', header: this.$t('view.sale.stockBasket.productNameTh'), minWidth: '160px', sortable: true },
        { field: 'productNameEn', header: this.$t('view.sale.stockBasket.productNameEn'), minWidth: '160px', sortable: true },
        { field: 'productTypeName', header: this.$t('view.sale.stockBasket.type'), minWidth: '120px', sortable: true },
        { field: 'productionTypeSize', header: this.$t('view.sale.stockBasket.goldSize'), minWidth: '100px', sortable: true },
        { field: 'location', header: this.$t('view.sale.stockBasket.location'), minWidth: '100px', sortable: true }
      ]
    }
  },

  watch: {
    isShow(val) {
      if (val) {
        this.resetForm()
        this.fetchStockData()
      }
    }
  },

  methods: {
    async fetchStockData() {
      const res = await this.stockStore.fetchDataSearch({
        take: this.take,
        skip: this.skip,
        sort: this.sort,
        formValue: this.form
      })
      this.stockData = this.stockStore.dataSearch || { data: [], total: 0 }
      if (shouldShowWoExactHint(this.form, res)) {
        warning(this.$t('view.stock.printBarcode.woNotFoundHint'), this.$t('alert.alertTitle.warning'))
      }
    },

    async onSearch() {
      this.skip = 0
      await this.fetchStockData()
    },

    onClear() {
      this.form = createStockSearchForm()
      this.skip = 0
      this.fetchStockData()
    },

    onSelectStock(data) {
      this.$emit('stockSelected', data.stockNumber)
      this.$emit('closeModal')
    },

    resetForm() {
      this.form = createStockSearchForm()
      this.skip = 0
      this.sort = []
      this.stockData = { data: [], total: 0 }
    },

    handlePageChange(e) {
      this.skip = e.first
      this.take = e.rows
      this.fetchStockData()
    },

    handleSortChange(e) {
      this.skip = e.first
      this.take = e.rows
      this.sort = e.multiSortMeta
        ? e.multiSortMeta.map((item) => ({
            field: item.field,
            dir: item.order === 1 ? 'asc' : 'desc'
          }))
        : []
      this.fetchStockData()
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';
@import '@/assets/scss/custom-style/standard-search-bar';
@import '@/assets/scss/responsive-style/web';
</style>
