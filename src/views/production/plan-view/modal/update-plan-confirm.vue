<template>
  <div class="plan-edit-confirm">
    <BaseDataTable
      :items="changeRows"
      :columns="changeColumns"
      :paginator="false"
      dataKey="field"
      scrollHeight="40vh"
      data-testid="change-table"
    />

    <BaseDataTable
      v-if="stockRows.length"
      :items="stockRows"
      :columns="stockColumns"
      :paginator="false"
      dataKey="key"
      scrollHeight="40vh"
      data-testid="stock-table"
    >
      <template #resultTemplate="{ data }">
        <div v-if="data.changed">{{ data.changed }}</div>
        <div v-if="data.kept" class="text-danger font-weight-bold">
          <i class="bi bi-exclamation-circle-fill mr-1"></i>{{ data.kept }}
        </div>
        <div v-if="data.reason">{{ data.reason }}</div>
        <div v-if="data.reservedNote">{{ data.reservedNote }}</div>
      </template>
    </BaseDataTable>
    <p v-else>{{ t('stockNone') }}</p>

    <SectionCardGeneric>
      <div v-for="note in notes" :key="note">
        <i class="bi bi-info-circle mr-2"></i>{{ note }}
      </div>
    </SectionCardGeneric>

    <FormFieldGeneric
      :label="t('reason')"
      :required="true"
      :error="reasonError"
      inputId="plan-edit-reason"
    >
      <TextareaGeneric
        id="plan-edit-reason"
        :modelValue="reason"
        :rows="3"
        @update:modelValue="$emit('update:reason', $event)"
      />
    </FormFieldGeneric>
  </div>
</template>

<script>
import BaseDataTable from '@/components/prime-vue/DataTableWithPaging.vue'
import FormFieldGeneric from '@/components/generic/FormFieldGeneric.vue'
import TextareaGeneric from '@/components/generic/TextareaGeneric.vue'
import SectionCardGeneric from '@/components/generic/SectionCardGeneric.vue'
import { formatDate } from '@/services/utils/dayjs'

const FIELD_LABELS = {
  mold: 'view.production.planTracking.mold',
  requestDate: 'view.production.planTracking.colRequestDate',
  customerNumber: 'view.production.planTracking.customerCode',
  customerType: 'view.production.planTracking.customerType',
  productName: 'view.production.planView.productName',
  productNumber: 'view.production.planTracking.colProductCode',
  productType: 'view.production.planTracking.productType',
  productQty: 'view.production.planTracking.colProductQty',
  productQtyUnit: 'view.production.planView.unitLabel',
  productDetail: 'view.production.planView.productDetail',
  remark: 'common.field.remark',
  gold: 'view.production.planTracking.goldColor',
  goldSize: 'view.production.planTracking.goldType',
  moldDesign: 'view.production.planView.editHeader.moldDesign'
}

export default {
  name: 'UpdatePlanConfirm',

  components: { BaseDataTable, FormFieldGeneric, TextareaGeneric, SectionCardGeneric },

  props: {
    preview: {
      type: Object,
      required: true
    },
    // { [field]: { key, options } } — ช่องที่ค่าเป็น code ต้องแปลเป็นชื่อจาก master
    masters: {
      type: Object,
      default: () => ({})
    },
    reason: {
      type: String,
      default: ''
    },
    reasonError: {
      type: String,
      default: ''
    }
  },

  emits: ['update:reason'],

  computed: {
    changedKeys() {
      return (this.preview.changes ?? []).map((change) => change.field)
    },
    changeColumns() {
      return [
        { field: 'label', header: this.t('colField'), sortable: false },
        { field: 'oldValue', header: this.t('colOld'), sortable: false },
        { field: 'newValue', header: this.t('colNew'), sortable: false }
      ]
    },
    changeRows() {
      return (this.preview.changes ?? []).map(({ field, oldValue, newValue }) => ({
        field,
        label: this.fieldLabel(field),
        oldValue: this.displayValue(field, oldValue),
        newValue: this.displayValue(field, newValue)
      }))
    },
    stockColumns() {
      return [
        { field: 'stockNumber', header: this.t('colStock'), sortable: false },
        { field: 'result', header: this.t('colResult'), sortable: false }
      ]
    },
    stockRows() {
      return (this.preview.stocks ?? []).map((stock, index) => ({
        key: `${stock.stockNumber}-${stock.productCode ?? ''}-${index}`,
        stockNumber: stock.stockNumber,
        changed:
          stock.isChanged && stock.changedFields?.length
            ? this.t('stockChanged', { fields: this.fieldList(stock.changedFields) })
            : '',
        kept: stock.keptFields?.length
          ? this.t('stockKept', { fields: this.fieldList(stock.keptFields) })
          : '',
        reason: stock.reason ?? '',
        reservedNote:
          stock.keptFields?.length && stock.reasonCode === 'RESERVED' ? this.t('reservedNote') : ''
      }))
    },
    notes() {
      const notes = [this.t('priceNote')]
      if (this.changedKeys.includes('productQty')) notes.push(this.t('qtyNote'))
      if (this.changedKeys.includes('productType')) notes.push(this.t('productTypeNote'))
      if (
        this.changedKeys.includes('mold') &&
        (this.preview.stocks ?? []).some((stock) => stock.isChanged)
      ) {
        notes.push(this.t('moldImageNote'))
      }
      const mismatch = this.preview.materialColorMismatchStockNumbers ?? []
      if (mismatch.length) {
        notes.push(`${this.t('materialColorNote')}: ${[...new Set(mismatch)].join(', ')}`)
      }
      notes.push(...(this.preview.warnings ?? []))
      return notes
    }
  },

  methods: {
    t(key, params) {
      return this.$t(`view.production.planView.editHeader.${key}`, params ?? {})
    },
    fieldLabel(field) {
      return FIELD_LABELS[field] ? this.$t(FIELD_LABELS[field]) : field
    },
    fieldList(fields) {
      return fields.map((field) => this.fieldLabel(field)).join(', ')
    },
    displayValue(field, value) {
      if (value === null || value === undefined || value === '') return '-'
      if (field === 'requestDate') return formatDate(value)
      const master = this.masters[field]
      const found = master?.options?.find((item) => item[master.key] === value)
      return found?.description ?? value
    }
  }
}
</script>

<style lang="scss" scoped>
.plan-edit-confirm > * + * {
  margin-top: var(--sp-lg);
}
</style>
