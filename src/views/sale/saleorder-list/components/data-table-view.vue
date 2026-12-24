<template>
  <div class="mt-2">
    <BaseDataTable
      :items="saleOrderStore.dataList.data"
      :totalRecords="saleOrderStore.dataList.total"
      :first="skip"
      dataKey="soNumber"
      :columns="columns"
      :perPage="take"
      :scrollHeight="'calc(100vh - 360px)'"
      :reorderableColumns="true"
      :showColumnSettings="true"
      :defaultSortMeta="[{ field: 'createDate', order: -1 }]"
      class="base-data-table"
      :rowClass="getRowClass"
      @page="handlePageChange"
      @sort="handleSortChange"
      @row-click="onRowClick"
    >
      <template #actionTemplate="{ data }">
        <div class="btn-action-container">
          <button class="btn btn-sm btn-main" :title="$t('common.btn.edit')" @click="onEdit(data)">
            <i class="bi bi-brush"></i>
          </button>
          <!-- <button
            class="btn btn-sm btn-green ml-2"
            :title="$t('common.btn.view')"
            @click="onView(data)"
          >
            <i class="bi bi-eye"></i>
          </button>
          <button
            class="btn btn-sm btn-green ml-2"
            :title="$t('view.sale.saleOrderList.createInvoice')"
            @click="onCreateInvoice(data)"
          >
            <i class="bi bi-receipt"></i>
          </button> -->
        </div>
      </template>

      <template #statusTemplate="{ data }">
        <div class="status-container">
          <span :class="getStatusBadgeClass(data.status)">{{ data.statusName }}</span>
        </div>
      </template>

      <template #deliveryDateTemplate="{ data }">
        <div>
          {{ formatDate(data.deliveryDate) }}
        </div>
      </template>

      <template #createDateTemplate="{ data }">
        <div>
          {{ formatDateTime(data.createDate) }}
        </div>
      </template>

      <template #currencyRateTemplate="{ data }">
        <div class="text-right">
          {{ Number(data.currencyRate || 0).toFixed(2) }}
        </div>
      </template>

      <template #markupTemplate="{ data }">
        <div class="text-right">{{ Number(data.markup || 0).toFixed(2) }}%</div>
      </template>

      <template #discountTemplate="{ data }">
        <div class="text-right">{{ Number(data.discount || 0).toFixed(2) }}%</div>
      </template>

      <template #depositPercentTemplate="{ data }">
        <div class="text-right">
          {{ data.depositPercent ? Number(data.depositPercent).toFixed(0) + '%' : '-' }}
        </div>
      </template>
    </BaseDataTable>
  </div>
</template>

<script>
import BaseDataTable from '@/components/prime-vue/DataTableWithPaging.vue'
import { usrSaleOrderApiStore } from '@/stores/modules/api/sale/sale-order-store.js'
import { formatDate, formatDateTime } from '@/services/utils/dayjs.js'
import dataTablePaging from '@/composables/useDataTablePaging.js'
import activeRowHighlight from '@/composables/useActiveRowHighlight.js'

export default {
  name: 'SaleOrderListDataTableView',

  components: {
    BaseDataTable
  },

  mixins: [dataTablePaging, activeRowHighlight],

  props: {
    modelForm: {
      type: Object,
      default: () => ({}),
      required: true
    }
  },

  setup() {
    const saleOrderStore = usrSaleOrderApiStore()
    return { saleOrderStore }
  },

  data() {
    return {
      activeRowIdField: 'soNumber',
      activeRowStorage: 'active-row-saleorder-list-dk'
    }
  },

  computed: {
    form() {
      return this.modelForm || {}
    },
    columns() {
      return [
        { field: 'action', header: '', width: '60px', sortable: false, frozen: true, alignFrozen: 'left' },
        { field: 'soNumber', header: this.$t('view.sale.saleOrderList.soNumber'), sortable: true, minWidth: '150px', frozen: true, alignFrozen: 'left' },
        { field: 'running', header: this.$t('view.sale.saleOrderList.running'), sortable: true, minWidth: '120px' },
        { field: 'customerName', header: this.$t('view.sale.saleOrderList.customerName'), sortable: true, minWidth: '180px' },
        { field: 'customerTel', header: this.$t('common.field.phone'), sortable: true, minWidth: '120px' },
        { field: 'customerEmail', header: this.$t('common.field.email'), sortable: true, minWidth: '150px' },
        { field: 'refQuotation', header: this.$t('view.sale.saleOrderList.refQuotation'), sortable: true, minWidth: '150px' },
        { field: 'currencyUnit', header: this.$t('view.sale.saleOrderList.currency'), sortable: true, minWidth: '80px' },
        { field: 'currencyRate', header: this.$t('view.sale.saleOrderList.currencyRate'), sortable: true, minWidth: '120px', template: 'currencyRateTemplate' },
        { field: 'status', header: this.$t('common.field.status'), sortable: true, minWidth: '100px', template: 'statusTemplate' },
        { field: 'deliveryDate', header: this.$t('view.sale.saleOrderList.deliveryDate'), sortable: true, minWidth: '140px', template: 'deliveryDateTemplate' },
        { field: 'createDate', header: this.$t('view.sale.saleOrderList.createDate'), sortable: true, minWidth: '140px', template: 'createDateTemplate' },
        { field: 'createBy', header: this.$t('view.sale.saleOrderList.createBy'), sortable: true, minWidth: '120px' },
        { field: 'remark', header: this.$t('common.field.remark'), sortable: true, minWidth: '150px' }
      ]
    }
  },

  watch: {
    async modelForm() {
      this.resetPaging()
    }
  },

  methods: {
    // Action handlers
    onEdit(data) {
      this.setActiveRow(data)
      // Navigate to edit sale order
      this.$router.push({
        path: '/sale-order',
        query: { soNumber: data.soNumber }
      })
    },

    onView(data) {
      this.setActiveRow(data)
      // Navigate to view sale order
      this.$router.push({
        path: '/sale-order',
        query: { soNumber: data.soNumber, mode: 'view' }
      })
    },

    onCreateInvoice(data) {
      // Show invoice modal for creating invoice from sale order
      this.$emit('create-invoice', data)
    },

    // Status styling
    getStatusBadgeClass(status) {
      const statusClasses = {
        1: 'badge badge-warning', // รอดำเนินการ
        2: 'badge badge-info', // กำลังดำเนินการ
        3: 'badge badge-success', // เสร็จสิ้น
        4: 'badge badge-danger' // ยกเลิก
      }
      return statusClasses[status] || 'badge badge-secondary'
    },

    // API Methods
    async fetchData() {
      await this.saleOrderStore.fetchList({
        take: this.take,
        skip: this.skip,
        sort: this.sort,
        formValue: this.form
      })
      this.scrollToActiveRow()
    },

    // Format helpers
    formatDateTime(date) {
      return date ? formatDateTime(date) : ''
    },

    formatDate(date) {
      return date ? formatDate(date) : ''
    }
  },


}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-data-table';
@import '@/assets/scss/custom-style/standard-form';

.btn-action-container {
  display: flex;
  justify-content: center;
  align-items: center;
}

.status-container {
  text-align: center;
}

.badge {
  padding: var(--sp-xs) var(--sp-sm);
  font-size: var(--fs-sm);
  border-radius: var(--radius-sm);
  color: white;
}

.badge-success {
  background-color: var(--base-green);
}

.badge-warning {
  background-color: var(--base-warning);
  color: #212529;
}

.badge-info {
  background-color: var(--base-green);
}

.badge-danger {
  background-color: var(--base-red);
}

.badge-secondary {
  background-color: #6c757d;
}
</style>
