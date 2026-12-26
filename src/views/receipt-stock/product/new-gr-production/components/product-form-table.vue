<template>
  <BaseDataTable
    :items="form"
    dataKey="stockReceiptNumber"
    :columns="columns"
    :paginator="false"
    :selectionMode="true"
    :itemsSelection="selectedItems"
    @update:itemsSelection="updateSelection"
    :disabledItems="itemsToDisable"
    :preSelectedItems="itemsToPreSelect"
    :expandable="true"
    :scrollHeight="scrollHeight"
    class="custom-form-table"
  >
    <!-- Auto index -->
    <template #noTemplate="{ index }">
      <div class="d-flex justify-content-center">
        <span>{{ index + 1 }}</span>
      </div>
    </template>

    <!-- Image -->
    <template #imageTemplate="{ data }">
      <div
        class="image-column-cell"
        :class="{ 'is-clickable': !data.isReceipt }"
        v-on="!data.isReceipt ? { click: (e) => onImageCellClick(e, data) } : {}"
      >
        <imagePreview
          v-if="data.imagePath"
          :imageName="data.imagePath"
          :path="data.imagePath"
          :type="type"
          :width="40"
          :height="40"
          :preview="false"
          :title="data.imageSuggestAuto ? $t('view.receiptStock.product.grProduction.imageSuggestNote', { source: data.imageSuggestSource || '-' }) : null"
        />
        <div v-else class="image-column-placeholder">
          <i class="bi bi-image"></i>
          <span>{{ $t('view.receiptStock.product.grProduction.noImage') }}</span>
        </div>
      </div>
    </template>

    <!-- Stock Number (+ top-up badge) -->
    <template #stockNumberTemplate="{ data }">
      <span>{{ data.stockNumber }}</span>
      <span v-if="data.topUpStockNumber" class="topup-badge">
        {{ $t('view.receiptStock.product.receiptLot.topUpBadge', { stockNumber: data.topUpStockNumber }) }}
      </span>
    </template>

    <!-- Product Number -->
    <template #productNumberTemplate="{ data }">
      <ProductNumberField
        :data="data"
        :getBgColor="getBgColor"
        :isRequiredField="isRequiredField"
        @update="(field, value) => onFieldUpdate(data, field, value)"
      />
      <div v-if="data.suggestAuto && data.topUpStockNumber" class="topup-note">
        {{ $t('view.receiptStock.product.receiptLot.suggestAutoNote', { stockNumber: data.topUpStockNumber }) }}
      </div>
      <div v-else-if="showChooseNote(data)" class="topup-note">
        {{ $t('view.receiptStock.product.receiptLot.suggestChooseNote', { count: data.suggestLots.length }) }}
      </div>
    </template>

    <!-- Mold Design -->
    <template #moldDesignTemplate="{ data }">
      <MoldDesignField
        :data="data"
        :getBgColor="getBgColor"
        :isRequiredField="isRequiredField"
        @update="(field, value) => onFieldUpdate(data, field, value)"
      />
    </template>

    <!-- Product Name EN -->
    <template #productNameEnTemplate="{ data }">
      <ProductNameField
        :data="data"
        :language="'EN'"
        :getBgColor="getBgColor"
        :isRequiredField="isRequiredField"
        @update="(field, value) => onFieldUpdate(data, field, value)"
        @search="onSearchProductName"
      />
      <template v-if="goldNotes[data.stockReceiptNumber]">
        <div
          v-for="(text, idx) in goldNotes[data.stockReceiptNumber].warnings"
          :key="idx"
          class="gold-note is-warning"
        >
          <i class="bi bi-exclamation-triangle-fill"></i>
          <span>{{ text }}</span>
        </div>
        <div v-if="goldNotes[data.stockReceiptNumber].info" class="gold-note">
          <i class="bi bi-info-circle"></i>
          <span>{{ goldNotes[data.stockReceiptNumber].info }}</span>
        </div>
      </template>
    </template>

    <!-- Product Name TH -->
    <template #productNameThTemplate="{ data }">
      <ProductNameField
        :data="data"
        :language="'TH'"
        :getBgColor="getBgColor"
        :isRequiredField="isRequiredField"
        @update="(field, value) => onFieldUpdate(data, field, value)"
        @search="onSearchProductName"
      />
    </template>

    <!-- Expansion slot -->
    <template #expansion="slotProps">
      <ProductExpansion
        :slotProps="slotProps"
        :formBarcode="formBarcode"
        :type="type"
        :masterStud="masterStud"
        :masterMaterialType="masterMaterialType"
        :masterGold="masterGold"
        :masterDiamondGrade="masterDiamondGrade"
        :masterGem="masterGem"
        :scrollHeight="scrollHeight"
        :materialColumns="materialColumns"
        :requiredStud="requiredStud"
        :isSilverPlan="isSilverPlan"
        :needsMetalSelect="needsMetalSelect"
        :getBgColor="getBgColor"
        :isRequiredField="isRequiredField"
        :breakdownData="data.breakDown || []"
        :locationOptions="locationOptions"
        :lotCount="lotCountFor(slotProps.data.stockNumber)"
        @selectImage="onSelectImage"
        @addMaterial="addMaterialItem"
        @removeMaterial="removeMaterialItem"
        @updateTypeBarcode="updateTypeBarcode"
        @loadFromBreakdown="onLoadFromBreakdown"
        @editAllMaterials="onEditAllMaterials"
      />
    </template>

    <!-- Footer -->
    <template #footer>
      <TableFooter
        :selectedItemsLength="checkItemSelectedLength()"
        :isOnDraft="isOnDraft"
        @fetchDraft="fetchDraft"
        @submit="$emit('submit')"
        @adjustBreakdown="$emit('adjustBreakdown')"
        @selectImageBulk="$emit('selectImageBulk')"
      />
    </template>
  </BaseDataTable>
</template>

<script>
import { defineAsyncComponent } from 'vue'

import BaseDataTable from '@/components/prime-vue/DataTableWithPaging.vue'
import ProductNumberField from './fields/product-number-field.vue'
import MoldDesignField from './fields/mold-design-field.vue'
import ProductNameField from './fields/product-name-field.vue'
import ProductExpansion from './product-expansion.vue'
import TableFooter from './table-footer.vue'
import { normalizeProductNumber } from '@/services/helper/receipt-lot/receipt-lot.js'
import { isSuggestDismissed } from '../../components/lot-suggest-mixin.js'

const imagePreview = defineAsyncComponent(() => import('@/components/prime-vue/ImagePreview.vue'))

export default {
  name: 'ProductFormTable',

  components: {
    BaseDataTable,
    imagePreview,
    ProductNumberField,
    MoldDesignField,
    ProductNameField,
    ProductExpansion,
    TableFooter
  },

  props: {
    form: {
      type: Array,
      required: true
    },
    selectedItems: {
      type: Array,
      required: true
    },
    itemsToDisable: {
      type: Array,
      default: () => []
    },
    itemsToPreSelect: {
      type: Array,
      default: () => []
    },
    scrollHeight: {
      type: String,
      default: ''
    },
    columns: {
      type: Array,
      required: true
    },
    materialColumns: {
      type: Array,
      required: true
    },
    formBarcode: {
      type: Object,
      required: true
    },
    type: {
      type: String,
      default: 'STOCK-PRODUCT'
    },
    masterStud: {
      type: Array,
      default: () => []
    },
    masterMaterialType: {
      type: Array,
      default: () => []
    },
    isSilverPlan: {
      type: Boolean,
      default: false
    },
    needsMetalSelect: {
      type: Boolean,
      default: false
    },
    masterGold: {
      type: Array,
      default: () => []
    },
    masterDiamondGrade: {
      type: Array,
      default: () => []
    },
    masterGem: {
      type: Array,
      default: () => []
    },
    requiredStud: {
      type: Boolean,
      default: false
    },
    isOnDraft: {
      type: Boolean,
      default: false
    },
    data: {
      type: Object,
      default: () => ({})
    },
    locationOptions: {
      type: Array,
      default: () => []
    },
    // { [stockReceiptNumber]: { warnings: [text], info: text } }
    goldNotes: {
      type: Object,
      default: () => ({})
    }
  },

  emits: [
    'update:selectedItems',
    'searchProductName',
    'selectImage',
    'selectImageBulk',
    'addMaterial',
    'removeMaterial',
    'updateTypeBarcode',
    'loadFromBreakdown',
    'editAllMaterials',
    'fetchDraft',
    'submit',
    'adjustBreakdown',
    'productNumberChange'
  ],

  methods: {
    onFieldUpdate(row, field, value) {
      row[field] = value
      if (field === 'productNumber') this.$emit('productNumberChange', row)
    },

    showChooseNote(row) {
      return !row.topUpStockNumber && !isSuggestDismissed(row, normalizeProductNumber(row.productNumber)) && (row.suggestLots?.length || 0) > 0
    },

    updateSelection(newSelection) {
      this.$emit('update:selectedItems', newSelection)
    },

    // silver lot: แผนเงินหลัง confirm จะโชว์เลขเดียวกันหลายแถว receipted — นับจำนวนแถวที่แชร์เลขเดียวกัน
    lotCountFor(stockNumber) {
      if (!stockNumber) return 0
      return this.form.filter((item) => item.isReceipt && item.stockNumber === stockNumber).length
    },

    getBgColor(isReceipt, data) {
      if (isReceipt) {
        return 'background-color: #e0e0e0'
      } else if (data) {
        return 'background-color: #b5dad4'
      } else {
        return 'background-color: #dad4b5'
      }
    },

    isRequiredField(data, size = false) {
      if (size) {
        return (
          !data.isReceipt &&
          this.selectedItems.some(
            (selected) => selected.stockReceiptNumber === data.stockReceiptNumber
          ) &&
          ['G', 'B', 'R', 'N'].includes(this.data?.productType)
        )
      } else {
        return (
          !data.isReceipt &&
          this.selectedItems.some(
            (selected) => selected.stockReceiptNumber === data.stockReceiptNumber
          )
        )
      }
    },

    checkItemSelectedLength() {
      return this.selectedItems.length > 0 ? this.selectedItems.length : 0
    },

    onSearchProductName(data, type) {
      this.$emit('searchProductName', data, type)
    },

    onSelectImage(data) {
      this.$emit('selectImage', data)
    },

    onImageCellClick(event, data) {
      event.stopPropagation()
      this.$emit('selectImage', data)
    },

    addMaterialItem(data) {
      this.$emit('addMaterial', data)
    },

    removeMaterialItem(data, item, index) {
      this.$emit('removeMaterial', data, item, index)
    },

    updateTypeBarcode(item, index) {
      console.log('product-form-table updateTypeBarcode:', item, index)
      this.$emit('updateTypeBarcode', item, index)
    },

    onLoadFromBreakdown(stockReceiptNumber) {
      this.$emit('loadFromBreakdown', stockReceiptNumber)
    },

    onEditAllMaterials() {
      this.$emit('editAllMaterials')
    },

    fetchDraft() {
      this.$emit('fetchDraft')
    }
  }
}
</script>

<style lang="scss" scoped>
.custom-form-table {
  :deep(.p-datatable) {
    .p-datatable-tbody {
      > tr {
        // row ที่ถูก preselect
        &[data-p-selectable='false'] {
          background-color: #ffe2a3 !important;

          > td {
            background-color: #ffe2a3 !important;
          }
        }

        // row ที่ถูกเลือกปกติ
        &[data-p-highlight='true']:not([data-p-selectable='false']) {
          background-color: var(--base-warning) !important;

          > td {
            background-color: #e0e0e0 !important;
            color: var(--base-font-color);
          }
        }

        // expansion row ของ row ที่ถูกเลือกปกติ
        &[data-p-highlight='true']:not([data-p-selectable='false']) + .p-datatable-row-expansion {
          > td {
            background-color: #e0e0e0 !important;
          }
        }
      }
    }
  }
}

.topup-badge {
  display: inline-block;
  margin-left: var(--sp-xs);
  padding: 2px var(--sp-sm);
  border-radius: var(--radius-sm);
  background-color: var(--base-warning);
  color: var(--base-font-color);
  font-size: var(--fs-sm);
  font-weight: 700;
}

.topup-note {
  margin-top: var(--sp-xs);
  font-size: var(--fs-sm);
  line-height: var(--lh-sm);
  color: var(--base-font-color);
}

.gold-note {
  display: flex;
  gap: var(--sp-xs);
  margin-top: var(--sp-xs);
  font-size: var(--fs-base);
  line-height: var(--lh-sm);
  color: var(--base-sub-color);
  white-space: normal;

  &.is-warning {
    color: var(--color-red-text);
    font-weight: 600;
  }
}

.image-column-cell {
  display: flex;
  align-items: center;
  justify-content: center;

  &.is-clickable {
    cursor: pointer;
  }
}

.image-column-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sp-xs);
  color: var(--base-sub-color);

  i {
    font-size: var(--fs-lg);
  }

  span {
    font-size: var(--fs-sm);
    line-height: var(--lh-sm);
  }
}
</style>