<template>
  <div class="app-container">
    <div v-if="notFound" class="not-found-container">
      <i class="bi bi-exclamation-circle"></i>
      <p>{{ notFoundMessage }}</p>
    </div>
    <template v-else>
      <searchView
        v-model:modelForm="form"
        :worker="data"
        @search="onSearch"
        @clear="onClear"
        @print-success="onPrintSuccess"
        @print-tracking="onPrintTracking"
      />
      <dataTableView
        :items="dataWages.items || []"
        :wageTypeFilter="form.wageTypeFilter"
        @filtered-items="onFilteredItemsChange"
      />
      <goldLossSlipModal
        :isShow="isShowSlipModal"
        :worker="data"
        :dateRange="form"
        :items="goldLossUnslippedItems"
        :rangeItems="goldLossRangeItems"
        @closeModal="isShowSlipModal = false"
        @saved="onSlipSaved"
      />
    </template>
  </div>
</template>

<script>
import api from '@/axios/axios-helper.js'
import { formatISOString } from '@/services/utils/dayjs'
import { usePlanWorkerApiStore } from '@/stores/modules/api/worker/plan-worker-store.js'
import { warning } from '@/services/alert/sweetAlerts.js'

import { WorkerWagesSuccessPdfBuilder } from '@/services/helper/pdf/worker-wages/worker-wages-success-pdf-builder.js'
import { WorkerWagesTrackingPdfBuilder } from '@/services/helper/pdf/worker-wages/worker-wages-tracking-pdf-builder.js'

import searchView from './components/search-view.vue'
import dataTableView from './components/data-table-view.vue'
// import ตรง (ไม่ async): vue-neat-modal ไม่แสดงถ้า mount ตอนถูกสั่งเปิดอยู่แล้ว ต้อง mount ก่อนผู้ใช้กดพิมพ์ได้
import goldLossSlipModal from './modal/gold-loss-slip-modal.vue'

const interfaceForm = {
  requestDateStart: new Date(new Date().setDate(new Date().getDate() - 30)),
  requestDateEnd: new Date(),
  wageTypeFilter: 'wages'
}

export default {
  name: 'WorkerDailyWages',

  components: {
    searchView,
    dataTableView,
    goldLossSlipModal
  },

  setup() {
    const workerStore = usePlanWorkerApiStore()
    return { workerStore }
  },

  data() {
    return {
      data: {},
      dataWages: {
        items: []
      },
      form: { ...interfaceForm },
      visibleWageItems: [],
      isShowSlipModal: false,
      notFound: false,
      notFoundMessage: ''
    }
  },

  computed: {
    goldLossUnslippedItems() {
      return this.visibleWageItems.filter((r) => r.isGoldLoss && !r.workerGoldLossSlipId)
    },

    goldLossRangeItems() {
      return (this.dataWages.items || []).filter((r) => r.isGoldLoss)
    }
  },

  methods: {
    async onSearch() {
      if (!this.form.requestDateStart || !this.form.requestDateEnd) return
      await this.search()
    },

    onClear() {
      this.form = { ...interfaceForm }
    },

    async search() {
      const params = {
        requestDateStart: formatISOString(this.form.requestDateStart),
        requestDateEnd: formatISOString(this.form.requestDateEnd),
        code: this.data.code
      }
      const res = await api.jewelry.post('Worker/SearchWorkerWages', params)
      if (res) {
        this.dataWages = { ...res }
      }
    },

    onFilteredItemsChange(items) {
      this.visibleWageItems = items
    },

    onPrintSuccess() {
      if (this.form.wageTypeFilter === 'goldLoss') {
        this.isShowSlipModal = true
        return
      }
      new WorkerWagesSuccessPdfBuilder(this.data, this.form, this.visibleWageItems, this.form.wageTypeFilter)
        .generatePDF().open()
    },

    onPrintTracking() {
      if (this.form.wageTypeFilter === 'goldLoss') {
        warning(this.$t('view.worker.workerDailyWages.warningGoldLossPrintMode'))
        return
      }
      new WorkerWagesTrackingPdfBuilder(this.data, this.form, this.visibleWageItems, this.form.wageTypeFilter)
        .generatePDF().open()
    },

    onSlipSaved({ slip }) {
      const pdfItems = slip.items || []
      new WorkerWagesSuccessPdfBuilder(this.data, this.form, pdfItems, 'goldLoss', slip)
        .generatePDF().open()
      this.isShowSlipModal = false
      this.onSearch()
    }
  },

  async created() {
    const code = this.$route.params.id
    if (!code) {
      this.notFound = true
      this.notFoundMessage = 'ไม่พบรหัสช่างในลิงก์'
      return
    }

    const res = await this.workerStore.fetchReturnSearch({
      skip: 0,
      take: 0,
      sort: [],
      formValue: { code, text: null, type: null, active: 1 }
    })

    const worker = res?.data?.[0]
    if (!worker) {
      this.notFound = true
      this.notFoundMessage = `ไม่พบข้อมูลช่างรหัส ${code}`
      return
    }

    this.data = { ...worker }
    this.form = { ...interfaceForm }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';

.not-found-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;

  i {
    font-size: 3rem;
    color: var(--base-font-color);
    margin-bottom: 16px;
  }

  p {
    font-size: 1rem;
    color: #6c757d;
  }
}
</style>
