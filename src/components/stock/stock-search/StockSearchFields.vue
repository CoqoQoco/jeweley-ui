<template>
  <div class="form-col-container">
    <template v-for="item in visibleFields" :key="item.key">
      <div>
        <span class="title-text">{{ $t(item.def.labelKey) }}</span>

        <InputTextGeneric
          v-if="item.def.type === 'input'"
          type="text"
          :modelValue="modelValue[item.key]"
          :trim="true"
          :bgInput="true"
          :placeholder="resolvePlaceholder(item.def)"
          @update:modelValue="setValue(item.key, $event)"
        />

        <MultiSelectGeneric
          v-else-if="item.def.type === 'multiselect'"
          :modelValue="modelValue[item.key]"
          :options="optionsBySource[item.def.source]"
          :optionLabel="item.def.optionLabel"
          :optionValue="item.def.optionValue"
          :placeholder="resolvePlaceholder(item.def)"
          :showClear="true"
          @update:modelValue="setValue(item.key, $event)"
        />

        <DropdownGeneric
          v-else-if="item.def.type === 'dropdown'"
          :modelValue="modelValue[item.key]"
          :options="optionsBySource[item.def.source]"
          :optionLabel="item.def.optionLabel"
          :optionValue="item.def.optionValue"
          :placeholder="resolvePlaceholder(item.def)"
          :showClear="!nonClearable.includes(item.key)"
          @update:modelValue="setValue(item.key, $event)"
        />

        <div v-else-if="item.def.type === 'range'" class="flex-group">
          <InputTextGeneric
            type="number"
            :min="0"
            :modelValue="modelValue.priceMin"
            :placeholder="$t('view.stock.product.pricePlaceholderMin')"
            @update:modelValue="setValue('priceMin', $event)"
          />
          <div class="mx-2">–</div>
          <InputTextGeneric
            type="number"
            :min="0"
            :modelValue="modelValue.priceMax"
            :placeholder="$t('view.stock.product.pricePlaceholderMax')"
            @update:modelValue="setValue('priceMax', $event)"
          />
        </div>

        <ToggleGroupGeneric
          v-if="item.key === 'materials' && modelValue.materials?.length >= 2"
          :modelValue="modelValue.materialMatch"
          :options="materialMatchOptions"
          :ariaLabel="$t('view.stock.product.materialLabel')"
          class="mt-2"
          @update:modelValue="setValue('materialMatch', $event)"
        />

        <CheckboxGeneric
          v-if="item.def.exactKey"
          class="mt-2"
          :modelValue="!!modelValue[item.def.exactKey]"
          :label="$t('view.stock.product.woExactLabel')"
          @update:modelValue="setValue(item.def.exactKey, $event)"
        />
      </div>
    </template>

    <slot name="extra" />
  </div>
</template>

<script>
import { hasRfidViewAccess } from '@/services/permission/stock-rfid-access.js'
import { STOCK_SEARCH_FIELDS } from '@/services/helper/stock/stock-search.js'
import { useMasterApiStore } from '@/stores/modules/api/master-store.js'
import { useStockLocationApiStore } from '@/stores/modules/api/stock/stock-location-api.js'

import MultiSelectGeneric from '@/components/prime-vue/MultiSelectGeneric.vue'
import DropdownGeneric from '@/components/prime-vue/DropdownGeneric.vue'
import CheckboxGeneric from '@/components/prime-vue/CheckboxGeneric.vue'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import ToggleGroupGeneric from '@/components/generic/ToggleGroupGeneric.vue'

export default {
  name: 'StockSearchFields',

  components: { MultiSelectGeneric, DropdownGeneric, CheckboxGeneric, InputTextGeneric, ToggleGroupGeneric },

  props: {
    fields: {
      type: Array,
      required: true
    },
    modelValue: {
      type: Object,
      required: true
    },
    nonClearable: {
      type: Array,
      default: () => []
    }
  },

  emits: ['update:modelValue'],

  setup() {
    const masterStore = useMasterApiStore()
    const locationStore = useStockLocationApiStore()
    return { masterStore, locationStore }
  },

  computed: {
    visibleFields() {
      return this.fields
        .filter((key) => STOCK_SEARCH_FIELDS[key])
        .map((key) => ({ key, def: STOCK_SEARCH_FIELDS[key] }))
        .filter((item) => item.def.permission !== 'rfidView' || hasRfidViewAccess())
    },
    neededSources() {
      return new Set(this.visibleFields.map((item) => item.def.source).filter(Boolean))
    },
    materialMatchOptions() {
      return [
        { value: 'all', label: this.$t('view.stock.product.materialMatchAll') },
        { value: 'any', label: this.$t('view.stock.product.materialMatchAny') }
      ]
    },
    optionsBySource() {
      const gemOptions = (this.masterStore.gem || [])
        .filter((item) => {
          const nameEn = (item.nameEn || '').toLowerCase()
          const code = (item.code || '').toUpperCase()
          return !nameEn.includes('diamond') && !code.startsWith('DI')
        })
        .map((item) => ({ value: item.code, label: `${item.nameTh} (${item.nameEn})` }))

      return {
        location: (this.locationStore.all || [])
          .filter((item) => item.isActive)
          .map((item) => ({ value: item.code, label: `${item.code} — ${item.nameTh}` })),
        productType: this.masterStore.productType,
        gold: this.masterStore.gold,
        goldSize: this.masterStore.goldSize,
        materials: [
          { value: 'DIAMOND', label: this.$t('view.stock.product.materialDiamondOption') },
          ...gemOptions
        ],
        receiptType: [{ value: 'production', description: 'Production' }],
        costDetail: [
          { value: true, description: this.$t('view.stock.product.hasCost') },
          { value: false, description: this.$t('view.stock.product.noCost') }
        ],
        tagStatus: [
          { value: 'bound', description: this.$t('view.stock.product.tag.filterBound') },
          { value: 'unbound', description: this.$t('view.stock.product.tag.filterUnbound') },
          { value: 'partial', description: this.$t('view.stock.product.tag.filterPartial') }
        ],
        priceStatus: [
          { value: 'NO_NORMAL', description: this.$t('view.stock.product.quickPrice.statusNoNormal') },
          { value: 'HAS_QUICK', description: this.$t('view.stock.product.quickPrice.statusHasQuick') }
        ],
        pieceStatus: [
          { value: 'IN_STOCK', description: this.$t('view.stock.product.inStock') },
          { value: 'RESERVED', description: this.$t('view.stock.product.reserved') },
          { value: 'SOLD', description: this.$t('view.stock.product.sold') }
        ]
      }
    }
  },

  methods: {
    resolvePlaceholder(def) {
      if (def.placeholderKey) return this.$t(def.placeholderKey)
      return def.placeholder || ''
    },
    setValue(key, value) {
      this.$emit('update:modelValue', { ...this.modelValue, [key]: value })
    }
  },

  async created() {
    const needed = this.neededSources
    if (needed.has('location')) await this.locationStore.fetchAllForMap()
    if (needed.has('productType')) await this.masterStore.fetchProductType()
    if (needed.has('gold')) await this.masterStore.fetchGold()
    if (needed.has('goldSize')) await this.masterStore.fetchGoldSize()
    if (needed.has('materials')) await this.masterStore.fetchGem()
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';
</style>
