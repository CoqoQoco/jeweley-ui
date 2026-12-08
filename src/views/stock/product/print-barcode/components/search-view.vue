<template>
  <SearchBarGeneric
    :title="$t('view.stock.printBarcode.title')"
    :description="$t('view.stock.printBarcode.desc')"
    @search="onSearch"
    @clear="onClear"
  >
    <template #fields>
      <div class="mode-row">
        <span class="title-text">{{ $t('view.stock.printBarcode.searchBy') }}</span>
        <ToggleGroupGeneric
          v-model="form.mode"
          :options="modeOptions"
          :ariaLabel="$t('view.stock.printBarcode.searchBy')"
        />
      </div>

      <div v-if="form.mode === 'filter'" class="fields-row">
        <StockSearchFields v-model="form" :fields="filterFields" :nonClearable="nonClearable" />
      </div>

      <template v-else>
        <div class="scan-row">
          <span class="title-text">{{ $t('view.stock.printBarcode.scanLabel') }}</span>
          <TextareaGeneric v-model="form.codesText" :rows="5" :placeholder="$t('view.stock.printBarcode.scanPlaceholder')" />
          <span class="scan-hint">{{ $t('view.stock.printBarcode.scanHint') }}</span>
        </div>
        <div class="fields-row">
          <StockSearchFields v-model="form" :fields="scanFields" :nonClearable="nonClearable" />
        </div>
      </template>
    </template>

    <template #actions-right>
      <ButtonGeneric
        variant="main"
        icon="bi-search"
        type="submit"
        :label="$t('common.btn.search')"
      />
      <ButtonGeneric
        variant="dark"
        icon="bi-x-circle"
        class="ml-2"
        :title="$t('common.btn.clear')"
        @click="onClear"
      />
    </template>
  </SearchBarGeneric>
</template>

<script>
import { warning } from '@/services/alert/sweetAlerts.js'
import { createStockSearchForm } from '@/services/helper/stock/stock-search.js'

import SearchBarGeneric from '@/components/generic/SearchBarGeneric.vue'
import ToggleGroupGeneric from '@/components/generic/ToggleGroupGeneric.vue'
import TextareaGeneric from '@/components/generic/TextareaGeneric.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import StockSearchFields from '@/components/stock/stock-search/StockSearchFields.vue'

const createForm = () => createStockSearchForm({ mode: 'filter', codesText: '', pieceStatus: 'IN_STOCK' })

export default {
  components: {
    SearchBarGeneric,
    ToggleGroupGeneric,
    TextareaGeneric,
    ButtonGeneric,
    StockSearchFields
  },

  emits: ['search', 'clear'],

  data() {
    return {
      form: createForm(),
      filterFields: ['woText', 'productNumber', 'mold', 'locationCodes', 'pieceStatus'],
      scanFields: ['pieceStatus'],
      nonClearable: ['pieceStatus']
    }
  },

  computed: {
    modeOptions() {
      return [
        { value: 'filter', label: this.$t('view.stock.printBarcode.modeFilter') },
        { value: 'scan', label: this.$t('view.stock.printBarcode.modeScan') }
      ]
    },
    hasCondition() {
      const f = this.form
      if (f.mode === 'filter') {
        return !!(f.woText || f.productNumber || f.mold || f.locationCodes?.length)
      }
      return !!String(f.codesText || '').trim()
    }
  },

  methods: {
    onSearch() {
      if (!this.hasCondition) {
        warning(this.$t('view.stock.printBarcode.needInput'), this.$t('alert.alertTitle.warning'))
        return
      }
      this.$emit('search', { ...this.form, locationCodes: [...(this.form.locationCodes || [])] })
    },

    onClear() {
      this.form = createForm()
      this.$emit('clear')
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';

.mode-row {
  display: flex;
  flex-direction: column;
  gap: var(--sp-sm);
}

.mode-row,
.scan-row,
.fields-row {
  grid-column: 1 / -1;
}

.scan-hint {
  display: block;
  margin-top: var(--sp-xs);
  font-size: var(--fs-sm);
  color: var(--base-sub-color);
}
</style>
