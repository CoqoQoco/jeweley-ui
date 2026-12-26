<template>
  <div class="app-container">
    <div class="filter-container-main mb-2">
      <pageTitle
        :title="`ข้อมูลแผนงานผลิต ใบจ่าย-รับคืนงาน เลขที่: ${data?.wo ?? ''}-${
          data?.woNumber ?? ''
        }`"
        description="ตรวจสอบ | เเก้ไข | ปรับปรุง แผนงานผลิตเเละรายละเอียดต่างๆ"
        :isShowBtnClose="false"
        :isShowRightSlot="true"
      >
        <template v-slot:rightSlot>
          <div
            class="text-center plan-status-badge"
            :class="getStatusSeverity(data.status)"
          >
            {{ data.statusName }}
          </div>
        </template>
      </pageTitle>
      <TabMenu :model="visibleTabs" :activeIndex="tabIndex" @update:activeIndex="onTabChange" />
    </div>

    <!-- plan view -->
    <div v-if="tabActive === 0">
      <keep-alive>
        <planView
          :modelValue="data"
          :modelMatValue="mat"
          :masterCustomerType="masterCustomerType"
          :masterProductType="masterProductType"
          @onShowFormHeaderUpdate="onUpdated('plan')"
          @onMeltJob="onUpdated('process')"
          @onCVDJob="fetchData('plan')"
        ></planView>
      </keep-alive>
      <keep-alive>
        <planViewUpdate
          :isShow="isUpdate.plan"
          :modelValue="data"
          :masterCustomerType="masterCustomerType"
          :masterProductType="masterProductType"
          :masterGold="masterGold"
          :masterGoldSize="masterGoldSize"
          @fetch="fetchData('plan')"
          @closeModal="onCloseModal"
        ></planViewUpdate>
      </keep-alive>
    </div>

    <!-- mat -->
    <div v-if="tabActive === 1">
      <planMat
        :modelValue="data"
        :modelMatValue="mat"
        :modelGoldItem="gold"
        @onShowFormMaterialUpdate="onUpdated('mat')"
        @fetch="fetchData('mat')"
      >
      </planMat>
      <planMatUpdate
        :isShow="isUpdate.mat"
        :modelValue="data"
        :masterGold="masterGold"
        :masterGoldSize="masterGoldSize"
        :masterGem="masterGem"
        :masterGemShape="masterGemShape"
        @fetch="fetchData('mat')"
        @closeModal="onCloseModal"
      >
      </planMatUpdate>
    </div>

    <div v-if="[0, 2, 3, 4, 5, 6, 8, 9].includes(tabActive)">
      <planProcess
        v-if="tabActive !== 0"
        :status="getStatusByTapActive()"
        :modelValue="data"
        :modelMatValue="mat"
        :masterStatus="masterStatus"
        :masterGold="masterGold"
        @onShowUpdate="onUpdated('process')"
        @transfer="onTransferJob"
        @refresh="fetchPlan"
      ></planProcess>
      <planProcessUpdate
        :isShow="isUpdate.process"
        :statusCode="getStatusByTapActive()"
        :modelValue="data"
        :modelMatValue="mat"
        :masterStatus="masterStatus"
        :masterGold="masterGold"
        @closeModal="onCloseModal"
        @fetch="fetchData('plan')"
      ></planProcessUpdate>
    </div>

    <div v-if="tabActive === 7 && canEdit">
      <planPriceView
        :modelValue="data"
        :modelMatValue="mat"
        :masterStatus="masterStatus"
        :masterGold="masterGold"
        @onShowAdd="onUpdated('price')"
        @fetch="fetchData('plan')"
        @receipt="onTransferProduct"
      ></planPriceView>
      <planPriceViewUpdate
        :isShow="isUpdate.price"
        :modelValue="data"
        :modelMatValue="mat"
        :masterStatus="masterStatus"
        :masterGold="masterGold"
        @closeModal="onCloseModal"
        @fetch="fetchData('plan')"
        @receipt="onTransferProduct"
      ></planPriceViewUpdate>
    </div>

    <div v-if="tabActive === 10 && canEdit">
      <planBOMView
        :modelValue="data"
        :modelMatValue="mat"
        :modelBomValue="bom"
        :modelTransactionBomValue="transactionBom"
        @bomSaved="fetchData('boms')"
      ></planBOMView>
    </div>

    <transferJob
      :isShow="isUpdate.transferJob"
      :statusTransferValue="statusTransferValue"
      :modelValue="jobTransfer"
      :masterStatusValue="masterStatus"
      @closeModal="onCloseModal"
      @fetch="fetchData('plan')"
    ></transferJob>
    <transferProduct
      :isShow="isUpdate.transferProduct"
      :statusTransferValue="statusTransferValue"
      :modelValue="jobTransfer"
      @closeModal="onCloseModal"
      @fetch="goReceipt"
    ></transferProduct>
  </div>
</template>

<script>
import TabMenu from 'primevue/tabmenu'

import pageTitle from '@/components/custom/page-title.vue'
import { usePlanSearchApiStore } from '@/stores/modules/api/plan-search-store.js'
import { useMasterApiStore } from '@/stores/modules/api/master-store.js'
import { usePlanBOMApiStore } from '@/stores/modules/api/plan/plan-bom-store.js'
import { confirmSubmit } from '@/services/alert/sweetAlerts.js'
import { hasProductionEditAccess } from '@/services/permission/production-access.js'

import planView from './components/plan-view.vue'
import planViewUpdate from './modal/update-plan-view.vue'

import planMat from './components/plan-mat-view.vue'
import planMatUpdate from './modal/update-mat-view.vue'

import transferJob from './modal/transfer-job-view.vue'
import transferProduct from './modal/transfer-product-view.vue'

import planProcess from './components/plan-process-view.vue'
import planProcessUpdate from './modal/update-process-view.vue'

import planPriceView from './components/plan-price-view.vue'
import planPriceViewUpdate from './modal/update-price-view.vue'

import planBOMView from './components/plan-bom-view.vue'

const interfaceIsUpdate = {
  plan: false,
  mat: false,
  process: false,
  price: false,
  melt: false,

  transferJob: false,
  transferProduct: false
}

export default {
  name: 'plan-view',
  components: {
    pageTitle,
    TabMenu,

    planView,
    planViewUpdate,

    planMat,
    planMatUpdate,

    transferJob,
    transferProduct,

    planProcess,
    planProcessUpdate,

    planPriceView,
    planPriceViewUpdate,

    planBOMView
  },

  setup() {
    const planSearchStore = usePlanSearchApiStore()
    const masterStore = useMasterApiStore()
    const planBOMStore = usePlanBOMApiStore()
    return { planSearchStore, masterStore, planBOMStore }
  },

  computed: {
    canEdit() {
      return hasProductionEditAccess()
    },
    // tabActive เก็บ id ของแท็บ (ไม่ใช่ตำแหน่ง) — ผู้ใช้ที่ไม่มี production:edit ไม่เห็นแท็บบัตรต้นทุน (id 7) จึงต้องแปลง id <-> ตำแหน่งเอง
    visibleTabs() {
      return this.canEdit ? this.tabItems : this.tabItems.filter((t) => t.id !== 7)
    },
    tabIndex() {
      return this.visibleTabs.findIndex((t) => t.id === this.tabActive)
    },
    masterProductType() {
      return this.masterStore.productType
    },
    masterCustomerType() {
      return this.masterStore.customerType
    },
    masterGold() {
      return this.masterStore.gold
    },
    masterGoldSize() {
      return this.masterStore.goldSize
    },
    masterGem() {
      return this.masterStore.gem
    },
    masterGemShape() {
      return this.masterStore.gemShape
    },
    masterStatus() {
      return this.masterStore.planStatus
    }
  },

  data() {
    return {
      tabActive: 0,
      tabItems: [
        { id: 0, label: this.$t('view.production.planView.tabDetail'), icon: 'bi bi-clipboard-data' },
        { id: 1, label: this.$t('view.production.planView.tabGold'), icon: 'bi bi-box-fill' },
        { id: 2, label: this.$t('view.production.planView.tabShape'), icon: 'bi bi-hammer' },
        { id: 3, label: this.$t('view.production.planView.tabGrindRaw'), icon: 'bi bi-hammer' },
        { id: 4, label: this.$t('view.production.planView.tabPickGem'), icon: 'bi bi-hammer' },
        { id: 5, label: this.$t('view.production.planView.tabEmbed'), icon: 'bi bi-hammer' },
        { id: 6, label: this.$t('view.production.planView.tabPolish'), icon: 'bi bi-hammer' },
        { id: 7, label: this.$t('view.production.planView.tabCostCard'), icon: 'bi bi-cash-coin' },
        { id: 8, label: this.$t('view.production.planView.tabDone'), icon: 'bi bi-clipboard-check-fill' },
        { id: 9, label: this.$t('view.production.planView.tabMelt'), icon: 'bi bi-clipboard-x-fill' }
      ],

      isUpdate: {
        ...interfaceIsUpdate
      },

      data: {}, //plan data from API
      mat: [], // material data from API
      gold: [], // gold data from API,
      bom: [], // BOM data from API,
      transactionBom: {},

      statusTransferValue: 0,
      jobTransfer: {}
    }
  },

  methods: {
    onTabChange(index) {
      const tab = this.visibleTabs[index]
      if (tab) this.tabActive = tab.id
    },
    getStatusSeverity(status) {
      switch (status) {
        case 9999:
          return 'box-status-process'
        case 500:
          return 'box-status-disable'
        case 100:
        case 95:
          return 'box-status-success'
        case 10:
        case 49:
        case 54:
        case 59:
        case 69:
        case 79:
        case 84:
        case 89:
        case 94:
          return 'box-status-process'
        case 50:
        case 55:
        case 60:
        case 70:
        case 80:
        case 85:
        case 90:
          return 'box-status-show'
      }
    },
    getStatusByTapActive() {
      //console.log('getStatusByTapActive', this.tabActive)
      switch (this.tabActive) {
        case 2:
          return 50
        case 3:
          return 60
        case 4:
          return 70
        case 5:
          return 80
        case 6:
          return 90
        case 7:
          return 50
        case 8:
          return 100
        case 9:
        case 0:
          return 500
        default:
          return 500
      }
    },

    onCloseModal() {
      this.isUpdate = {
        ...interfaceIsUpdate
      }
    },
    onUpdated(type) {
      //console.log('onUpdated', type)
      this.isUpdate[type] = true
    },

    //trnasfer
    onTransferJob(job, from) {
      this.statusTransferValue = from
      this.jobTransfer = { ...job }

      //console.log('onTransferJob; job', this.jobTransfer)
      //console.log('onTransferJob; form', this.statusTransferValue)

      this.isUpdate.transferJob = true
      //this.interfaceIsShowUpdate.transferJob = true
    },
    onTransferProduct(job, from) {
      this.statusTransferValue = from
      this.jobTransfer = { ...job }

      this.isUpdate.transferProduct = true
    },
    goReceipt(value) {
      this.$router.push({ name: 'goods-receipt-production', params: { id: value } })
    },
    onMeltJob() {
      confirmSubmit(
        `แผนผลิต: ${this.data.wo}-${this.data.woNumber}`,
        'ยืนยันการหลอม',
        async () => {}
      )
    },

    // ------ Apis ------
    // ไม่รอสาย fetchPlan/BOM: ฟอร์มแก้ไขต้องมีตัวเลือกแม้สายนั้นช้าหรือล้ม
    fetchMasters() {
      return Promise.all([
        this.masterStore.fetchProductType(),
        this.masterStore.fetchCustomerType(),
        this.masterStore.fetchGold(),
        this.masterStore.fetchGoldSize(),
        this.masterStore.fetchGem(),
        this.masterStore.fetchGemShape(),
        this.masterStore.fetchPlanStatus()
      ])
    },
    async fetchData(type) {
      switch (type) {
        case 'plan':
          this.fetchPlan()
          this.tabActive = 0
          break
        case 'mat':
          this.fetchMat()
          this.tabActive = 0
          break
        case 'boms':
          this.fetchBOM()
          this.tabActive = 10
          break
      }

      this.onCloseModal()
    },
    async fetchPlan() {
      this.data = await this.planSearchStore.fetchProductionPlanGet({
        id: this.id
      })
    },
    async fetchMat() {
      this.mat = await this.planSearchStore.fetchProductionPlanMateriaGet({
        id: this.id
      })
    },
    async fetchBOM() {
      this.bom = await this.planBOMStore.fetchGet({
        id: this.id
      })
    },
    async fetchTransactionBOM() {
      this.transactionBom = await this.planBOMStore.fetchTransaction({
        id: this.id
      })
    },

    async fetchDataGoldCostItem(planNumber) {
      const res = await this.planSearchStore.fetchDataGoldCostItem({
        planNumber: planNumber
      })

      if (res) {
        this.gold = [...res.data]
      }
    }
  },

  async created() {
    this.$nextTick(async () => {
      const url = window.location.href
      this.id = url.split('/').slice(-1)[0]

      this.fetchMasters()

      await this.fetchPlan()
      await this.fetchMat()
      await this.fetchBOM()
      await this.fetchTransactionBOM()

      if (this.data) {
        this.fetchDataGoldCostItem(`${this.data.wo}-${this.data.woNumber}`)
      }
    })
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';

.plan-status-badge {
  font-size: var(--fs-base);
  width: 200px;
}
</style>
