<template>
  <SectionCardGeneric :title="$t('view.sale.exportShipment.sectionItems')" icon="bi-box-seam" headerStyle="filled">
    <template #header-actions>
      <span class="items-count-badge">{{ $t('view.sale.exportShipment.itemsBadge', { count: items.length }) }}</span>
    </template>

    <!-- บรรทัดผลการยิงเขียนในหน้านี้ก่อน (ตัดสินใจ ก) — ย้ายเข้า ScanInput กลางใน 1B-2 TK202612210009 -->
    <div class="scan-block" @keydown.esc="onScanEscape">
      <div class="title-text mb-2">{{ scanLabel }}</div>
      <div class="scan-row">
        <ToggleGroupGeneric
          :modelValue="scanMode"
          :options="scanModeOptions"
          :ariaLabel="$t('view.sale.exportShipment.scan.modeAria')"
          :disabled="scanDisabled"
          tone="main"
          @update:modelValue="onModeChange"
        />
        <div class="scan-field">
          <ScanInput
            :id="scanInputId"
            v-model="scanValue"
            :placeholder="scanPlaceholder"
            :disabled="scanDisabled"
            :funcForSingleItem="onScan"
          />
        </div>
      </div>
      <div class="scan-line" :class="{ 'scan-line--alert': isScanAlert, 'scan-line--idle': isScanIdle }" role="status" aria-live="polite">
        <span v-if="!isScanIdle" class="scan-line__icon"><i class="bi" :class="scanIcon"></i></span>
        <span class="scan-line__text" :class="{ 'scan-line__text--muted': isScanIdle }">{{ scanLineText }}</span>
        <ButtonGeneric
          v-if="scanMsg && scanMsg.undo"
          variant="outline"
          :label="$t('view.sale.exportShipment.scan.undo')"
          @click="onUndo"
        />
        <ButtonGeneric
          v-if="isScanAlert"
          variant="plain"
          icon="bi-x-lg"
          :aria-label="$t('view.sale.exportShipment.scan.close')"
          @click="scanMsg = null"
        />
      </div>
    </div>

    <div class="items-toolbar">
      <ButtonGeneric
        variant="main"
        icon="bi-plus-circle"
        :label="$t('view.sale.exportShipment.addFromStock')"
        :disabled="!editable"
        @click="$emit('add-item')"
      />
      <ButtonGeneric
        variant="outline"
        icon="bi-calculator"
        :label="$t('view.sale.exportShipment.recalcAll')"
        class="ml-2"
        :disabled="!editable || items.length === 0"
        @click="$emit('recalc-all')"
      />
      <ButtonGeneric
        v-if="editable && selectedItems.length"
        variant="red"
        icon="bi-trash"
        :label="$t('view.sale.exportShipment.deleteSelected', { count: selectedItems.length })"
        class="ml-2"
        @click="onRemoveSelected"
      />
    </div>

    <div v-if="items.length === 0" class="empty-state">
      <i class="bi bi-inbox empty-icon"></i>
      <span class="empty-text">{{ $t('view.sale.exportShipment.noItems') }}</span>
    </div>

    <BaseDataTable
      v-else
      :items="pagedItems"
      :totalRecords="items.length"
      :columns="columns"
      :perPage="perPage"
      :paginator="true"
      :rowsPerPageOptions="[20, 50, 100]"
      :selectionMode="editable"
      selectionType="multiple"
      :itemsSelection="selectedItems"
      :first="skip"
      :rowClass="rowClass"
      dataKey="id"
      scrollHeight="480px"
      @update:itemsSelection="selectedItems = $event"
      @page="onPageChange"
    >
      <template #descriptionTemplate="{ data }">
        <span v-if="!editable">{{ data.description }}</span>
        <InputTextGeneric v-else :modelValue="data.description" @update:modelValue="updateField(data.id, 'description', $event)" />
      </template>

      <template #netWeightTemplate="{ data }">
        <div class="text-right">{{ fmt(data.netWeight, 3) }}</div>
      </template>

      <template #goldWeightTemplate="{ data }">
        <div class="text-right">{{ fmt(data.goldWeight, 2) }}</div>
      </template>

      <template #stoneWeightTemplate="{ data }">
        <div class="text-right">{{ fmt(data.stoneWeight, 2) }}</div>
      </template>

      <template #diamondWeightTemplate="{ data }">
        <div class="text-right">{{ fmt(data.diamondWeight, 3) }}</div>
      </template>

      <template #qtyTemplate="{ data }">
        <span v-if="!editable" class="text-right d-block">{{ data.qty }}</span>
        <InputTextGeneric v-else type="number" min="0" :modelValue="data.qty" @update:modelValue="updateField(data.id, 'qty', $event)" />
      </template>

      <template #unitPriceTemplate="{ data }">
        <span v-if="!editable" class="text-right d-block">{{ formatNumber(data.unitPrice) }}</span>
        <InputTextGeneric v-else type="number" min="0" step="0.01" :modelValue="data.unitPrice" @update:modelValue="updateField(data.id, 'unitPrice', $event)" />
      </template>

      <template #amountTemplate="{ data }">
        <div class="text-right">{{ formatNumber(computeAmount(data)) }}</div>
      </template>

      <template #parcelNoTemplate="{ data }">
        <span v-if="!editable">{{ data.parcelNo }}</span>
        <InputTextGeneric v-else type="number" min="0" :modelValue="data.parcelNo" @update:modelValue="updateField(data.id, 'parcelNo', $event)" />
      </template>

      <template v-if="editable" #actionTemplate="{ data }">
        <div class="text-center">
          <ButtonGeneric variant="red" icon="bi-trash" :title="$t('common.btn.delete')" @click="$emit('remove-items', [data.id])" />
        </div>
      </template>

      <template #footer>
        <div class="items-footer">
          <div class="items-footer-row">
            <span class="footer-label">{{ $t('view.sale.exportShipment.totalNetWeight') }}</span>
            <span class="footer-value">{{ fmt(totals.netWeight, 3) }}</span>
          </div>
          <div class="items-footer-row">
            <span class="footer-label">{{ $t('view.sale.exportShipment.totalGoldWeight') }}</span>
            <span class="footer-value">{{ fmt(totals.goldWeight, 2) }}</span>
          </div>
          <div class="items-footer-row">
            <span class="footer-label">{{ $t('view.sale.exportShipment.totalStoneWeight') }}</span>
            <span class="footer-value">{{ fmt(totals.stoneWeight, 2) }}</span>
          </div>
          <div class="items-footer-row">
            <span class="footer-label">{{ $t('view.sale.exportShipment.totalDiamondWeight') }}</span>
            <span class="footer-value">{{ fmt(totals.diamondWeight, 3) }}</span>
          </div>
          <div class="items-footer-row items-footer-row--highlight">
            <span class="footer-label">{{ $t('view.sale.exportShipment.grandTotalAmount') }}</span>
            <span class="footer-value">{{ formatNumber(totals.amount) }}</span>
          </div>
        </div>
      </template>
    </BaseDataTable>
  </SectionCardGeneric>
</template>

<script>
import { formatNumber } from '@/services/utils/decimal.js'
import { restoreRemovedRow } from '../helpers/merge-items.js'
import { isSameStockNumber } from '@/services/helper/stock-number.js'

import SectionCardGeneric from '@/components/generic/SectionCardGeneric.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import ToggleGroupGeneric from '@/components/generic/ToggleGroupGeneric.vue'
import ScanInput from '@/components/custom/scan-input.vue'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import BaseDataTable from '@/components/prime-vue/DataTableWithPaging.vue'
import { confirmThenSubmit } from '@/composables/useConfirmSubmit.js'

export default {
  name: 'ExportShipmentItemsSection',

  components: {
    SectionCardGeneric,
    ButtonGeneric,
    ToggleGroupGeneric,
    ScanInput,
    InputTextGeneric,
    BaseDataTable
  },

  props: {
    items: {
      type: Array,
      default: () => []
    },
    editable: {
      type: Boolean,
      default: true
    },
    running: {
      type: [String, Number],
      default: null
    },
    scanAdd: {
      type: Function,
      default: null
    },
    scanRemove: {
      type: Function,
      default: null
    }
  },

  emits: ['update:items', 'add-item', 'remove-items', 'recalc-all'],

  data() {
    return {
      skip: 0,
      perPage: 50,
      selectedItems: [],
      scanInputId: 'export-shipment-scan-input',
      scanMode: 'add',
      scanValue: '',
      scanBusy: false,
      scanMsg: null,
      lastScanOk: null,
      highlightId: null
    }
  },

  computed: {
    scanDisabled() {
      return !this.editable || !this.running
    },

    scanModeOptions() {
      return [
        { value: 'add', label: this.$t('view.sale.exportShipment.scan.modeAdd') },
        { value: 'remove', label: this.$t('view.sale.exportShipment.scan.modeRemove') }
      ]
    },

    scanPlaceholder() {
      return this.$t(`view.sale.exportShipment.scan.${this.scanMode === 'add' ? 'placeholderAdd' : 'placeholderRemove'}`)
    },

    isScanIdle() {
      return this.scanDisabled || !this.scanMsg
    },

    scanLabel() {
      return this.t(this.scanMode === 'add' ? 'labelAdd' : 'labelRemove')
    },

    isScanAlert() {
      return !!this.scanMsg && (this.scanMsg.type === 'error' || this.scanMsg.type === 'warn')
    },

    scanIcon() {
      if (this.scanMsg.type === 'success') return 'bi-check-lg'
      if (this.isScanAlert) return 'bi-exclamation-lg'
      return 'bi-info-lg'
    },

    scanLineText() {
      if (this.scanDisabled) return this.t('disabled')
      return this.scanMsg ? this.scanMsg.text : this.t(this.scanMode === 'add' ? 'idleAdd' : 'idleRemove')
    },

    pagedItems() {
      return this.items.slice(this.skip, this.skip + this.perPage)
    },

    totals() {
      return this.items.reduce(
        (acc, it) => {
          acc.netWeight += Number(it.netWeight) || 0
          acc.goldWeight += Number(it.goldWeight) || 0
          acc.stoneWeight += Number(it.stoneWeight) || 0
          acc.diamondWeight += Number(it.diamondWeight) || 0
          acc.amount += this.computeAmount(it)
          return acc
        },
        { netWeight: 0, goldWeight: 0, stoneWeight: 0, diamondWeight: 0, amount: 0 }
      )
    },

    columns() {
      const columns = [
        { field: 'itemNo', header: this.$t('view.sale.exportShipment.colItemNo'), width: '70px', sortable: false },
        { field: 'stockNumber', header: this.$t('view.sale.exportShipment.colStockNo'), minWidth: '110px', sortable: false },
        { field: 'stockNumberOrigin', header: this.$t('view.sale.exportShipment.colStockNoOrigin'), minWidth: '120px', sortable: false },
        { field: 'description', header: this.$t('view.sale.exportShipment.colDescription'), minWidth: '200px', sortable: false },
        { field: 'netWeight', header: this.$t('view.sale.exportShipment.colNetWeight'), minWidth: '90px', sortable: false },
        { field: 'goldWeight', header: this.$t('view.sale.exportShipment.colGoldWeight'), minWidth: '90px', sortable: false },
        { field: 'stoneWeight', header: this.$t('view.sale.exportShipment.colStoneWeight'), minWidth: '90px', sortable: false },
        { field: 'diamondWeight', header: this.$t('view.sale.exportShipment.colDiamondWeight'), minWidth: '90px', sortable: false },
        { field: 'qty', header: this.$t('view.sale.exportShipment.colQty'), minWidth: '90px', sortable: false },
        { field: 'unitPrice', header: this.$t('view.sale.exportShipment.colUnitPrice'), minWidth: '110px', sortable: false },
        { field: 'amount', header: this.$t('view.sale.exportShipment.colAmount'), minWidth: '110px', sortable: false },
        { field: 'parcelNo', header: this.$t('view.sale.exportShipment.colParcelNo'), minWidth: '90px', sortable: false }
      ]

      if (this.editable) {
        columns.push({ field: 'action', header: '', width: '60px', sortable: false })
      }

      return columns
    }
  },

  watch: {
    items() {
      this.selectedItems = []
      if (this.skip >= this.items.length) this.skip = 0
    }
  },

  methods: {
    t(key, params) {
      return this.$t(`view.sale.exportShipment.scan.${key}`, params)
    },

    setScanMsg(type, text, undo = null) {
      this.scanMsg = { type, text, undo }
    },

    focusScan() {
      this.$nextTick(() => document.getElementById(this.scanInputId)?.focus())
    },

    onModeChange(mode) {
      this.scanMode = mode
      this.scanMsg = null
      this.highlightId = null
      this.focusScan()
    },

    onScanEscape() {
      this.scanValue = ''
      this.scanMsg = null
    },

    rowClass(data) {
      return data.id === this.highlightId ? 'row-highlight' : ''
    },

    findRowsByCode(code) {
      const byStock = this.items.filter((it) => isSameStockNumber(it.stockNumber, code))
      return byStock.length ? byStock : this.items.filter((it) => isSameStockNumber(it.stockNumberOrigin, code))
    },

    async showRow(id) {
      this.highlightId = id
      const index = this.items.findIndex((it) => it.id === id)
      if (index < 0) return
      this.skip = Math.floor(index / this.perPage) * this.perPage
      await this.$nextTick()
      this.$el.querySelector('.row-highlight')?.scrollIntoView({ block: 'nearest' })
    },

    async onScan(rawCode) {
      const code = String(rawCode ?? '').trim()
      if (!code || this.scanBusy || this.scanDisabled) return
      if (this.lastScanOk && this.lastScanOk.code === code && Date.now() - this.lastScanOk.at < 300) return

      this.scanBusy = true
      this.highlightId = null
      try {
        if (this.scanMode === 'add') {
          await this.runAdd(code)
        } else {
          await this.runRemove(code)
        }
      } finally {
        this.scanBusy = false
        this.focusScan()
      }
    },

    markScanOk(code) {
      this.scanValue = ''
      this.lastScanOk = { code, at: Date.now() }
    },

    async runAdd(code, { undone = false } = {}) {
      const result = await this.scanAdd(code)
      await this.$nextTick()

      if (result.status === 'added') {
        this.markScanOk(code)
        const item = result.item
        if (item) await this.showRow(item.id)
        if (undone) {
          this.setScanMsg('info', this.t('undone'))
        } else if (item) {
          this.setScanMsg(
            'success',
            this.t('added', { code, n: item.itemNo, description: item.description || '' }),
            () => this.runUndoAdd(item.id)
          )
        } else {
          this.setScanMsg('success', this.t('addedNoRow', { code }))
        }
        return
      }

      if (result.status === 'duplicate') {
        const existing = this.findRowsByCode(code)[0]
        if (existing) await this.showRow(existing.id)
        this.setScanMsg('warn', existing ? this.t('duplicate', { code, n: existing.itemNo }) : this.t('duplicateNoRow', { code }))
        this.scanValue = ''
        return
      }

      const keyByStatus = { notInStock: 'notInStock', ambiguous: 'ambiguous', notFound: 'notFound', error: 'requestError' }
      this.setScanMsg(result.status === 'error' ? 'error' : 'warn', this.t(keyByStatus[result.status] || 'notFound', { code }))
    },

    async runRemove(code) {
      const matches = this.findRowsByCode(code)
      if (matches.length === 0) {
        this.setScanMsg('warn', this.t('removeNotFound', { code }))
        return
      }
      if (matches.length > 1) {
        this.setScanMsg('warn', this.t('removeMulti', { code }))
        return
      }

      const target = { ...matches[0] }
      const originalIndex = this.items.findIndex((it) => it.id === target.id)
      const result = await this.scanRemove(target.id)
      if (result.status !== 'removed') {
        this.setScanMsg('error', this.t('removeError'))
        return
      }
      await this.$nextTick()
      this.markScanOk(code)
      this.setScanMsg(
        'success',
        this.t('removed', { code, count: this.items.length }),
        () => this.runUndoRemove(target, originalIndex)
      )
    },

    async runUndoAdd(itemId) {
      if (this.scanBusy) return
      this.scanBusy = true
      try {
        const result = await this.scanRemove(itemId)
        await this.$nextTick()
        this.highlightId = null
        if (result.status === 'removed') {
          this.setScanMsg('info', this.t('undone'))
        } else {
          this.setScanMsg('error', this.t('removeError'))
        }
      } finally {
        this.scanBusy = false
        this.focusScan()
      }
    },

    async runUndoRemove(removed, index) {
      if (this.scanBusy) return
      this.scanBusy = true
      try {
        await this.runAdd(removed.stockNumber, { undone: true })
        const added = this.items.find((it) => it.stockNumber === removed.stockNumber)
        if (added) {
          this.$emit('update:items', restoreRemovedRow(this.items, added.id, removed, index))
          await this.$nextTick()
          await this.showRow(added.id)
        }
      } finally {
        this.scanBusy = false
        this.focusScan()
      }
    },

    onUndo() {
      this.scanMsg?.undo?.()
    },

    onPageChange(e) {
      this.skip = e.first
      this.perPage = e.rows
    },

    updateField(id, field, value) {
      const numericFields = ['qty', 'unitPrice', 'parcelNo']
      const parsed = numericFields.includes(field) ? Number(value) : value
      const updated = this.items.map((it) => (it.id === id ? { ...it, [field]: parsed } : it))
      this.$emit('update:items', updated)
    },

    computeAmount(data) {
      const unitPrice = Number(data.unitPrice) || 0
      const qty = Number(data.qty) || 0
      return Math.round(unitPrice * qty * 100) / 100
    },

    onRemoveSelected() {
      const ids = this.selectedItems.map((it) => it.id)
      if (!ids.length) return
      confirmThenSubmit(
        this.$t('view.sale.exportShipment.confirmRemoveMsg', { count: ids.length }),
        this.$t('view.sale.exportShipment.confirmRemoveTitle'),
        () => {
          this.$emit('remove-items', ids)
        }
      )
    },

    fmt(value, decimals = 2) {
      return (Number(value) || 0).toFixed(decimals)
    },

    formatNumber(value) {
      return formatNumber(value, 2)
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/responsive-style/web';
@import '@/assets/scss/custom-style/standard-form.scss';

.scan-block {
  max-width: 960px;
  margin-bottom: var(--sp-lg);
}

.scan-row {
  display: flex;
  align-items: stretch;
  gap: var(--sp-sm);
}

.scan-field {
  flex: 1;
  min-width: 0;
}

.scan-line {
  display: flex;
  align-items: center;
  gap: var(--sp-sm);
  min-height: 40px;
  margin-top: var(--sp-sm);
  padding: var(--sp-xs) var(--sp-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-card-bg);
  font-size: var(--fs-base);
  color: var(--base-font-color);
}

.scan-line--alert {
  background: var(--color-highlight-bg);

  .scan-line__text {
    font-weight: 700;
  }
}

.scan-line--idle {
  min-height: var(--sp-xl);
  padding: 0 var(--sp-xs);
  border-color: transparent;
  background: transparent;
}

.scan-line__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: var(--sp-xl);
  height: var(--sp-xl);
  border-radius: 50%;
  background: var(--base-font-color);
  color: var(--on-inverse);
  font-size: var(--fs-sm);
}

.scan-line__text {
  flex: 1;
  min-width: 0;
}

.scan-line__text--muted {
  color: var(--base-sub-color);
}

:deep(.p-datatable-tbody > tr.row-highlight > td) {
  background: var(--color-highlight-bg) !important;
}

.items-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-xs);
  margin-bottom: var(--sp-md);
}

.items-count-badge {
  display: inline-flex;
  align-items: center;
  padding: var(--sp-xs) var(--sp-md);
  background: var(--overlay-white-chip);
  color: var(--on-inverse);
  border-radius: var(--radius-sm);
  font-size: var(--fs-sm);
  font-weight: 700;
  white-space: nowrap;
}

.items-footer {
  padding: var(--sp-sm) 0;
}

.items-footer-row {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: var(--sp-md);
  padding: var(--sp-xs) var(--sp-lg);
  font-size: var(--fs-base);
  color: var(--base-font-color);
}

.items-footer-row--highlight {
  margin-top: var(--sp-xs);
  padding-top: var(--sp-sm);
  border-top: 1px solid var(--color-border);
  font-weight: 700;
  font-size: var(--fs-lg);
}

.footer-label {
  opacity: 0.8;
}

.footer-value {
  min-width: 120px;
  text-align: right;
  font-weight: 600;
}

.items-footer-row--highlight .footer-value {
  font-weight: 700;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--sp-2xl) var(--sp-lg);
  gap: var(--sp-sm);
}

.empty-icon {
  font-size: 2.5rem;
  color: var(--base-green);
  opacity: 0.5;
}

.empty-text {
  color: var(--base-font-color);
  opacity: 0.6;
  font-size: var(--fs-base);
}
</style>
