<template>
  <div class="filter-container-searchBar">
    <form @submit.prevent="onSearch">
      <div>
        <pageTitle :title="$t('view.stock.moveLocation.searchTitle')" :isShowBtnClose="false" />

        <StockSearchFields v-model="form" :fields="primaryFields" />

        <dialogView
          :isShow="isShow.dialog"
          @closeDialog="closeDialog"
          @search="dialogSearch"
          :txtHeader="$t('view.stock.gem.searchMore')"
        >
          <template #content>
            <StockSearchFields v-model="form" :fields="dialogFields">
              <template #extra>
                <!-- last move from location -->
                <div>
                  <span class="title-text">{{ $t('view.stock.moveLocation.lastMoveFromLocation') }}</span>
                  <MultiSelectGeneric
                    v-model="form.lastMoveFromLocations"
                    :options="locationOptions"
                    optionLabel="label"
                    optionValue="value"
                    :placeholder="$t('common.label.all')"
                    :showClear="true"
                  />
                </div>

                <!-- last move by -->
                <div>
                  <span class="title-text">{{ $t('view.stock.moveLocation.lastMoveBy') }}</span>
                  <InputTextGeneric
                    v-model.trim="form.lastMoveBy"
                    :placeholder="$t('view.stock.moveLocation.placeholder.lastMoveBy')"
                  />
                </div>

                <!-- last move date range -->
                <div>
                  <span class="title-text">{{ $t('view.stock.moveLocation.lastMoveDate') }}</span>
                  <DateRangeGeneric
                    :startDate="form.lastMoveDateFrom"
                    :endDate="form.lastMoveDateTo"
                    :startPlaceholder="$t('common.label.start')"
                    :endPlaceholder="$t('common.label.end')"
                    @update:startDate="form.lastMoveDateFrom = $event"
                    @update:endDate="form.lastMoveDateTo = $event"
                  />
                </div>
              </template>
            </StockSearchFields>
          </template>
        </dialogView>

        <div class="btn-submit-container-between">
          <div class="d-flex align-items-center">
            <ButtonGeneric
              variant="main"
              icon="bi-arrow-left-right"
              :label="$t('view.stock.moveLocation.moveBtn')"
              :disabled="selectedCount === 0"
              :title="$t('view.stock.moveLocation.moveBtn')"
              @click="onMove"
            />
            <span v-if="selectedCount > 0" class="ml-2 selected-count">
              {{ $t('view.stock.moveLocation.selectedCount', { count: selectedCount }) }}
            </span>
          </div>
          <div>
            <ButtonGeneric
              variant="outline"
              icon="bi-journal-text"
              class="mr-2"
              :label="$t('view.stock.moveLocation.manualBtn')"
              :title="$t('view.stock.moveLocation.manualBtnTitle')"
              @click="$emit('manual')"
            />
            <ButtonGeneric variant="green" icon="bi-search" type="submit" :title="$t('common.btn.search')" />
            <ButtonGeneric
              variant="sub-main"
              icon="bi-zoom-in"
              class="ml-2"
              :title="$t('common.btn.advancedSearch')"
              @click="onShowDialog"
            />
            <ButtonGeneric
              variant="dark"
              icon="bi-x-circle"
              class="ml-2"
              :title="$t('common.btn.clear')"
              @click="onClear"
            />
            <ButtonGeneric
              variant="green"
              icon="bi-filetype-csv"
              class="ml-2"
              :disabled="!(moveStore.dataSearch.total > 0)"
              @click="onExport"
            />
          </div>
        </div>
      </div>
    </form>
  </div>
</template>

<script>
import { defineAsyncComponent } from 'vue'
import MultiSelectGeneric from '@/components/prime-vue/MultiSelectGeneric.vue'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import DateRangeGeneric from '@/components/prime-vue/DateRangeGeneric.vue'
import StockSearchFields from '@/components/stock/stock-search/StockSearchFields.vue'
import { useStockLocationApiStore } from '@/stores/modules/api/stock/stock-location-api.js'
import { useStockMoveLocationApiStore } from '@/stores/modules/api/stock/stock-move-location-api.js'

const pageTitle = defineAsyncComponent(() => import('@/components/custom/page-title.vue'))
const dialogView = defineAsyncComponent(() => import('@/components/prime-vue/DialogSearchView.vue'))

export default {
  name: 'MoveLocationSearchView',

  components: {
    pageTitle,
    MultiSelectGeneric,
    InputTextGeneric,
    ButtonGeneric,
    DateRangeGeneric,
    StockSearchFields,
    dialogView
  },

  setup() {
    const locationStore = useStockLocationApiStore()
    const moveStore = useStockMoveLocationApiStore()
    return { locationStore, moveStore }
  },

  props: {
    modelForm: {
      type: Object,
      default: () => ({})
    },
    selectedCount: {
      type: Number,
      default: 0
    }
  },

  emits: ['search', 'clear', 'move', 'manual', 'export'],

  watch: {
    modelForm: {
      handler(val) {
        this.form = { ...val }
      },
      deep: true
    }
  },

  computed: {
    locationOptions() {
      return this.locationStore.all
        .filter((item) => item.isActive)
        .map((item) => ({ value: item.code, label: `${item.code} — ${item.nameTh}` }))
    }
  },

  data() {
    return {
      form: { ...this.modelForm },
      isShow: { dialog: false },
      primaryFields: ['stockNumber', 'stockNumberOrigin', 'productNumber', 'locationCodes'],
      dialogFields: [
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
    }
  },

  methods: {
    onSearch() {
      this.$emit('search', this.form)
    },
    onClear() {
      this.$emit('clear')
    },
    onMove() {
      this.$emit('move')
    },
    onExport() {
      this.$emit('export', this.form)
    },
    dialogSearch() {
      this.isShow.dialog = false
      this.$emit('search', this.form)
    },
    onShowDialog() {
      this.isShow.dialog = true
    },
    closeDialog() {
      this.isShow.dialog = false
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-search-bar';
@import '@/assets/scss/custom-style/standard-form.scss';

.selected-count {
  font-size: 0.875rem;
  color: var(--base-font-color);
  font-weight: 600;
}
</style>
