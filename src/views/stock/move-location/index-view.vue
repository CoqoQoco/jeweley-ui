<template>
  <div class="app-container">
    <searchView
      v-model:modelForm="form"
      :selectedCount="selectedItems.length"
      @search="onSearchFilter"
      @clear="onClearFilter"
      @move="onMove"
      @manual="isShowManual = true"
      @export="onExport"
    />
    <dataTableView
      v-model:modelForm="search"
      v-model:modelFormExport="formExport"
      @update:selection="onSelectionChange"
      @history="onHistory"
    />
    <moveLocationView
      :isShow="isShowMove"
      :selectedItems="selectedItems"
      @closeModal="onCloseModal"
      @fetch="onFetch"
    />
    <manualView
      :isShow="isShowManual"
      @closeModal="isShowManual = false"
    />
    <historyView
      :isShow="isShowHistory"
      :stockNumber="historyStockNumber"
      @closeModal="isShowHistory = false"
    />
  </div>
</template>

<script>
import searchView from './components/search-view.vue'
import dataTableView from './components/data-table-view.vue'
import moveLocationView from './modal/move-location-view.vue'
import manualView from './modal/manual-view.vue'
import historyView from './modal/history-view.vue'
import { warning } from '@/services/alert/sweetAlerts.js'
import { createStockSearchForm } from '@/services/helper/stock/stock-search.js'
import { useMasterApiStore } from '@/stores/modules/api/master-store.js'

const createForm = () =>
  createStockSearchForm({
    lastMoveFromLocations: [],
    lastMoveBy: null,
    lastMoveDateFrom: null,
    lastMoveDateTo: null
  })

export default {
  name: 'MoveLocationIndexView',

  components: {
    searchView,
    dataTableView,
    moveLocationView,
    manualView,
    historyView
  },

  setup() {
    const masterStore = useMasterApiStore()
    return { masterStore }
  },

  data() {
    return {
      form: createForm(),
      search: createForm(),
      formExport: createForm(),
      selectedItems: [],
      isShowMove: false,
      isShowManual: false,
      isShowHistory: false,
      historyStockNumber: null
    }
  },

  methods: {
    onSearchFilter(data) {
      this.search = { ...data }
    },

    onClearFilter() {
      this.form = createForm()
      this.search = createForm()
      this.selectedItems = []
    },

    onSelectionChange(items) {
      this.selectedItems = items || []
    },

    onMove() {
      if (this.selectedItems.length === 0) {
        warning(this.$t('view.stock.moveLocation.warnSelectItem'), this.$t('view.stock.moveLocation.warnSelectItemTitle'))
        return
      }
      this.isShowMove = true
    },

    onCloseModal() {
      this.isShowMove = false
    },

    onFetch() {
      this.selectedItems = []
      this.search = { ...this.form }
    },

    onExport(data) {
      this.formExport = { ...data }
    },

    onHistory(data) {
      this.historyStockNumber = data.stockNumber
      this.isShowHistory = true
    }
  },

  async created() {
    this.$nextTick(async () => {
      this.search = { ...this.form }
      await this.masterStore.fetchGold()
      await this.masterStore.fetchGoldSize()
      await this.masterStore.fetchProductType()
    })
  }
}
</script>

<style lang="scss" scoped></style>
