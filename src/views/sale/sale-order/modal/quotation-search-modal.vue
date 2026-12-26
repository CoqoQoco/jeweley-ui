<template>
  <div>
    <modal :showModal="isShowModal" @closeModal="closeModal" :width="'90%'" :fitHeight="true">
      <template v-slot:content>
        <div class="title-text-lg-header mb-2">
          <span>{{ $t('view.sale.saleOrder.selectQuotationTitle') }}</span>
        </div>
        
        <!-- Search Form -->
        <div class="filter-container-searchBar">
          <form @submit.prevent="searchQuotations">
            <div class="form-col-container">
              <div>
                <span class="title-text">{{ $t('view.sale.quotationList.number') }}</span>
                <InputTextGeneric
                  v-model="searchForm.number"
                  type="text"
                  placeholder="EX: QUO-2025-001"
                  :trim="true"
                />
              </div>
            </div>

            <dialogView
              :isShow="showDialogs.dialog"
              @closeDialog="closeDialog"
              @search="dialogSearch"
              :txtHeader="$t('common.label.advancedSearch')"
            >
              <template #content>
                <div class="form-col-container">
                  <div>
                    <span class="title-text">{{ $t('view.sale.saleOrder.customerName') }}</span>
                    <InputTextGeneric
                      v-model="searchForm.customerName"
                      type="text"
                      :placeholder="$t('view.sale.saleOrder.customerName')"
                      :trim="true"
                    />
                  </div>

                  <div>
                    <span class="title-text">{{ $t('view.sale.saleOrder.currency') }}</span>
                    <InputTextGeneric
                      v-model="searchForm.currency"
                      type="text"
                      placeholder="EX: USD, THB"
                      :trim="true"
                    />
                  </div>

                  <div>
                    <span class="title-text">{{ $t('view.sale.quotationList.createBy') }}</span>
                    <InputTextGeneric
                      v-model="searchForm.createBy"
                      type="text"
                      :placeholder="$t('view.sale.quotationList.createBy')"
                      :trim="true"
                    />
                  </div>
                </div>

                <div class="form-col-container mt-2">
                  <div>
                    <span class="title-text">{{ $t('view.sale.quotationList.createDate') }}</span>
                    <div class="flex-group">
                      <CalendarGeneric
                        class="w-100"
                        v-model="searchForm.createDateStart"
                        :maxDate="searchForm.createDateEnd"
                        :showIcon="true"
                        :manualInput="false"
                        :placeholder="$t('common.label.startDate')"
                        dateFormat="dd/mm/yy"
                      />
                      <div class="mx-2"><i class="bi bi-arrow-right"></i></div>
                      <CalendarGeneric
                        class="w-100"
                        v-model="searchForm.createDateEnd"
                        :minDate="searchForm.createDateStart"
                        :showIcon="true"
                        :manualInput="false"
                        :placeholder="$t('common.label.endDate')"
                        dateFormat="dd/mm/yy"
                      />
                    </div>
                  </div>

                  <div>
                    <span class="title-text">{{ $t('view.sale.quotationList.quotationDate') }}</span>
                    <div class="flex-group">
                      <CalendarGeneric
                        class="w-100"
                        v-model="searchForm.quotationDateStart"
                        :maxDate="searchForm.quotationDateEnd"
                        :showIcon="true"
                        :manualInput="false"
                        :placeholder="$t('common.label.startDate')"
                        dateFormat="dd/mm/yy"
                      />
                      <div class="mx-2"><i class="bi bi-arrow-right"></i></div>
                      <CalendarGeneric
                        class="w-100"
                        v-model="searchForm.quotationDateEnd"
                        :minDate="searchForm.quotationDateStart"
                        :showIcon="true"
                        :manualInput="false"
                        :placeholder="$t('common.label.endDate')"
                        dateFormat="dd/mm/yy"
                      />
                    </div>
                  </div>
                </div>
              </template>
            </dialogView>

            <div class="btn-submit-container">
              <button class="btn btn-sm btn-main mr-2" type="submit" :title="$t('common.btn.search')">
                <span><i class="bi bi-search"></i></span>
              </button>
              <button
                class="btn btn-sm btn-sub-main mr-2"
                type="button"
                :title="$t('common.btn.more')"
                @click="onShowDialog"
              >
                <span><i class="bi bi-zoom-in"></i></span>
              </button>
              <button class="btn btn-sm btn-dark mr-2" type="button" @click="clearSearch" :title="$t('common.btn.clear')">
                <span><i class="bi bi-x-circle"></i></span>
              </button>
            </div>
          </form>
        </div>

        <!-- Results Table -->
        <div class="mt-2">
          <BaseDataTable
            :items="quotations"
            :totalRecords="totalRecords"
            :first="skip"
            dataKey="number"
            :columns="columns"
            :perPage="take"
            :scrollHeight="'calc(100vh - 450px)'"
            class="base-data-table"
            @page="handlePageChange"
            @sort="handleSortChange"
          >
            <template #actionTemplate="{ data }">
              <div class="btn-action-container">
                <button
                  class="btn btn-sm btn-green"
                  @click="selectQuotation(data)"
                  :title="$t('view.sale.saleOrder.selectQuotationTitle')"
                >
                  <i class="bi bi-check-circle mr-1"></i>
                  {{ $t('common.btn.select') }}
                </button>
              </div>
            </template>

            <template #statusTemplate="{ data }">
              <div class="status-container">
                <span :class="getStatusClass(data.status)">
                  {{ getStatusText(data.status) }}
                </span>
              </div>
            </template>

            <template #dateTemplate="{ data }">
              <div>
                {{ formatDate(data.date) }}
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
              <div class="text-right">
                {{ Number(data.markUp || 0).toFixed(2) }}%
              </div>
            </template>

            <template #discountTemplate="{ data }">
              <div class="text-right">
                {{ Number(data.discount || 0).toFixed(2) }}%
              </div>
            </template>

            <template #freightTemplate="{ data }">
              <div class="text-right">
                {{ data.freight ? Number(data.freight).toFixed(2) : '-' }}
              </div>
            </template>

            <template #customerTemplate="{ data }">
              <div>
                <strong>{{ data.customerName }}</strong>
                <br>
                <small class="text-muted">{{ data.customerPhone }}</small>
              </div>
            </template>
          </BaseDataTable>
        </div>
      </template>
    </modal>
  </div>
</template>

<script>
import { defineAsyncComponent } from 'vue'
import BaseDataTable from '@/components/prime-vue/DataTableWithPaging.vue'
import CalendarGeneric from '@/components/prime-vue/CalendarGeneric.vue'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import { usrQuotationApiStore } from '@/stores/modules/api/sale/quotation-store.js'
import { formatDate, formatDateTime } from '@/services/utils/dayjs.js'
import { formatDecimal } from '@/services/utils/decimal.js'
import dataTablePaging from '@/composables/useDataTablePaging.js'
import { hasMarginAccess } from '@/services/permission/margin-access.js'

const modal = defineAsyncComponent(() => import('@/components/modal/modal-view.vue'))
const dialogView = defineAsyncComponent(() => import('@/components/prime-vue/DialogSearchView.vue'))

export default {
  name: 'QuotationSearchModal',

  components: {
    modal,
    CalendarGeneric,
    dialogView,
    BaseDataTable,
    InputTextGeneric
  },

  mixins: [dataTablePaging],

  props: {
    isShow: {
      type: Boolean,
      default: false
    }
  },

  emits: ['closeModal', 'select'],

  setup() {
    const quotationStore = usrQuotationApiStore()
    return { quotationStore }
  },

  watch: {
    isShow(newVal) {
      if (newVal) {
        this.fetchData()
      }
    }
  },

  data() {
    return {
      quotations: [],
      totalRecords: 0,
      searchForm: {
        number: '',
        customerName: '',
        currency: '',
        createBy: '',
        createDateStart: null,
        createDateEnd: null,
        quotationDateStart: null,
        quotationDateEnd: null
      },
      showDialogs: {
        dialog: false
      }
    }
  },

  computed: {
    isShowModal() {
      return this.isShow
    },
    canViewMargin() {
      return hasMarginAccess()
    },
    columns() {
      const cols = [
        { field: 'action', header: this.$t('common.field.action'), width: '120px', sortable: false },
        { field: 'number', header: this.$t('view.sale.saleOrder.quotationRef'), sortable: true, minWidth: '150px' },
        { field: 'running', header: this.$t('view.sale.quotationList.running'), sortable: true, minWidth: '120px' },
        { field: 'customerName', header: this.$t('view.sale.saleOrderList.customerName'), sortable: true, minWidth: '200px', template: 'customerTemplate' },
        { field: 'currency', header: this.$t('view.sale.saleOrderList.currency'), sortable: true, minWidth: '80px' },
        { field: 'currencyRate', header: this.$t('view.sale.saleOrderList.currencyRate'), sortable: true, minWidth: '120px', template: 'currencyRateTemplate' },
        { field: 'markUp', header: this.$t('view.sale.quotationList.markup'), sortable: true, minWidth: '100px', template: 'markupTemplate' },
        { field: 'discount', header: this.$t('view.sale.quotationList.discount'), sortable: true, minWidth: '100px', template: 'discountTemplate' },
        { field: 'freight', header: this.$t('view.sale.quotationList.freight'), sortable: true, minWidth: '100px', template: 'freightTemplate' },
        { field: 'date', header: this.$t('view.sale.saleOrder.soDate'), sortable: true, minWidth: '140px', template: 'dateTemplate' },
        { field: 'createDate', header: this.$t('view.sale.saleOrderList.createDate'), sortable: true, minWidth: '140px', template: 'createDateTemplate' },
        { field: 'createBy', header: this.$t('view.sale.saleOrderList.createBy'), sortable: true, minWidth: '120px' }
      ]

      // ไม่มีสิทธิ์เห็น markup / ส่วนลด — ตัดออกจากตารางค้นหาใบเสนอราคา
      return this.canViewMargin ? cols : cols.filter((col) => col.field !== 'markUp' && col.field !== 'discount')
    }
  },

  methods: {
    async fetchData() {
      await this.quotationStore.fetchList({
        take: this.take,
        skip: this.skip,
        sort: this.sort,
        formValue: this.searchForm
      })
      this.quotations = this.quotationStore.dataList.data
      this.totalRecords = this.quotationStore.dataList.total
    },

    async searchQuotations() {
      this.resetPaging()
    },

    dialogSearch() {
      this.showDialogs.dialog = false
      this.searchQuotations()
    },

    clearSearch() {
      this.searchForm = {
        number: '',
        customerName: '',
        currency: '',
        createBy: '',
        createDateStart: null,
        createDateEnd: null,
        quotationDateStart: null,
        quotationDateEnd: null
      }
      this.resetPaging()
    },

    onShowDialog() {
      this.showDialogs.dialog = true
    },

    closeDialog() {
      this.showDialogs.dialog = false
    },

    selectQuotation(quotation) {
      this.$emit('select', quotation)
      this.closeModal()
    },

    closeModal() {
      this.$emit('closeModal')
    },

    formatDate(date) {
      return formatDate(date)
    },

    formatDateTime(date) {
      return formatDateTime(date)
    },

    formatCurrency(amount) {
      return formatDecimal(amount, 2)
    },

    getStatusClass(status) {
      const statusClasses = {
        draft: 'badge badge-secondary',
        pending: 'badge badge-warning',
        confirmed: 'badge badge-success',
        rejected: 'badge badge-danger',
        expired: 'badge badge-dark'
      }
      return statusClasses[status] || 'badge badge-secondary'
    },

    getStatusText(status) {
      const key = `view.sale.quotation.status.${status}`
      return this.$te(key) ? this.$t(key) : this.$t('view.sale.quotation.status.unknown')
    }
  },

  async mounted() {
    if (this.isShow) {
      await this.fetchData()
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-search-bar';
@import '@/assets/scss/custom-style/standard-form.scss';
@import '@/assets/scss/custom-style/standard-data-table.scss';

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

  &.badge-secondary {
    background-color: #6c757d;
    color: white;
  }

  &.badge-warning {
    background-color: var(--base-warning);
    color: #212529;
  }

  &.badge-success {
    background-color: var(--base-green);
    color: white;
  }

  &.badge-danger {
    background-color: var(--base-red);
    color: white;
  }

  &.badge-dark {
    background-color: #343a40;
    color: white;
  }
}

.text-right {
  text-align: right;
}

.text-center {
  text-align: center;
}
</style>