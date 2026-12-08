<template>
  <div class="filter-container-searchBar">
    <form @submit.prevent="onSearch">
      <div>
        <div>
          <pageTitle
            :title="title || $t('view.stock.product.searchTitle')"
            :description="description || $t('view.stock.product.searchDesc')"
            :isShowBtnClose="false"
          >
          </pageTitle>
        </div>

        <StockSearchFields v-model="form" :fields="primaryFields">
          <template #extra>
            <slot name="extra-fields" />
          </template>
        </StockSearchFields>

        <dialogView
          :isShow="isShow.dialog"
          @closeDialog="closeDialog"
          @search="dialogSearch"
          :txtHeader="$t('view.stock.gem.searchMore')"
        >
          <template #content>
            <SectionCardGeneric
              :title="$t('view.stock.product.sectionSpecTitle')"
              headerStyle="legend"
              class="dialog-section"
            >
              <StockSearchFields v-model="form" :fields="specFields" />
            </SectionCardGeneric>

            <SectionCardGeneric
              :title="$t('view.stock.product.sectionOtherTitle')"
              headerStyle="legend"
              class="dialog-section"
            >
              <StockSearchFields v-model="form" :fields="otherFields" />
            </SectionCardGeneric>
          </template>
        </dialogView>

        <div class="btn-submit-container-between">
          <div>
            <ButtonGeneric
              v-if="showTag && canViewTag"
              variant="outline"
              icon="bi-broadcast"
              :label="$t('view.stock.product.tag.readBtn')"
              :disabled="tagMode"
              :title="tagMode ? $t('view.stock.product.tag.readingTitle') : null"
              @click="$emit('readTags')"
            />
          </div>
          <div>
            <ButtonGeneric variant="main" icon="bi-search" type="submit" :title="$t('common.btn.search')" />
            <div class="btn-badge-wrap ml-2">
              <ButtonGeneric
                variant="sub-main"
                icon="bi-zoom-in"
                :title="$t('common.btn.more')"
                @click="onShowDialog"
              />
              <span
                v-if="activeFilterCount > 0"
                class="filter-badge"
                :title="$t('view.stock.product.filterBadgeTooltip')"
              >{{ activeFilterCount }}</span>
            </div>
            <ButtonGeneric
              variant="dark"
              icon="bi-x-circle"
              class="ml-2"
              :title="$t('common.btn.clear')"
              @click="onClear"
            />
            <ButtonGeneric
              v-if="showExport"
              variant="main"
              icon="bi-filetype-csv"
              class="ml-2"
              :disabled="!(productStore.dataSearch.total > 0)"
              :title="$t('common.btn.export')"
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
const pageTitle = defineAsyncComponent(() => import('@/components/custom/page-title.vue'))
const dialogView = defineAsyncComponent(() => import('@/components/prime-vue/DialogSearchView.vue'))

import { usrStockProductApiStore } from '@/stores/modules/api/stock/product-api.js'
import { warning } from '@/services/alert/sweetAlerts.js'
import { hasRfidViewAccess } from '@/services/permission/stock-rfid-access.js'
import { countActiveFilters } from '@/services/helper/stock/stock-search.js'

import StockSearchFields from '@/components/stock/stock-search/StockSearchFields.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import SectionCardGeneric from '@/components/generic/SectionCardGeneric.vue'

const interfaceIsShow = {
  dialog: false
}
export default {
  components: {
    pageTitle,
    StockSearchFields,
    ButtonGeneric,
    SectionCardGeneric,
    dialogView
  },

  setup() {
    const productStore = usrStockProductApiStore()
    return { productStore }
  },

  props: {
    modelForm: {
      type: Object,
      default: () => ({})
    },
    title: {
      type: String,
      default: ''
    },
    description: {
      type: String,
      default: ''
    },
    showExport: {
      type: Boolean,
      default: true
    },
    showTag: {
      type: Boolean,
      default: false
    },
    tagMode: {
      type: Boolean,
      default: false
    }
  },

  emits: ['search', 'clear', 'export', 'readTags'],

  computed: {
    canViewTag() {
      return hasRfidViewAccess()
    },
    primaryFields() {
      return ['stockNumber', 'stockNumberOrigin', 'productNumber', 'locationCodes', 'priceStatus']
    },
    specFields() {
      return ['productType', 'gold', 'goldSize', 'materials', 'priceRange']
    },
    otherFields() {
      const fields = [
        'receiptType',
        'mold',
        'productNameEn',
        'productNameTh',
        'woText',
        'size',
        'hasCostDetail'
      ]
      if (this.showTag && this.canViewTag) fields.push('tagStatus')
      fields.push('pieceStatus')
      return fields
    },
    activeFilterCount() {
      return countActiveFilters(this.form, [...this.specFields, ...this.otherFields])
    }
  },

  watch: {
    modelForm: {
      handler(val) {
        this.form = { ...val }
      },
      deep: true
    }
  },

  data() {
    return {
      form: { ...this.modelForm },
      isShow: { ...interfaceIsShow }
    }
  },

  methods: {
    // ---------------- event
    isPriceRangeValid() {
      const { priceMin, priceMax } = this.form
      const hasMin = priceMin !== null && priceMin !== undefined && priceMin !== ''
      const hasMax = priceMax !== null && priceMax !== undefined && priceMax !== ''
      if (!hasMin || !hasMax) return true
      return Number(priceMin) <= Number(priceMax)
    },
    onSearch() {
      if (!this.isPriceRangeValid()) {
        warning(this.$t('view.stock.product.priceRangeInvalid'), this.$t('alert.alertTitle.warning'))
        return
      }
      this.$emit('search', this.form)
    },
    onExport() {
      this.$emit('export', this.form)
    },
    dialogSearch() {
      if (!this.isPriceRangeValid()) {
        warning(this.$t('view.stock.product.priceRangeInvalid'), this.$t('alert.alertTitle.warning'))
        return
      }
      this.isShow.dialog = false
      this.$emit('search', this.form)
    },
    onClear() {
      this.$emit('clear')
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

.dialog-section {
  margin-bottom: var(--sp-lg);

  &:last-child {
    margin-bottom: 0;
  }
}

.btn-badge-wrap {
  position: relative;
  display: inline-block;
}

.filter-badge {
  position: absolute;
  top: calc(var(--sp-xs) * -1.5);
  right: calc(var(--sp-xs) * -1.5);
  min-width: var(--sp-lg);
  height: var(--sp-lg);
  padding: 0 var(--sp-xs);
  border-radius: var(--radius-lg);
  background: var(--base-warning);
  color: var(--base-font-color);
  font-size: var(--fs-sm);
  line-height: var(--sp-lg);
  text-align: center;
  font-weight: 700;
  pointer-events: none;
}
</style>
