<template>
  <div class="app-container">
    <ticketDashboard />

    <SearchBarGeneric
      :title="$t('view.ticket.manageTitle')"
      :description="$t('view.ticket.manageDesc')"
      @search="onSearch"
      @clear="onClear"
    >
      <template #fields>
        <div class="form-field">
          <span class="title-text">{{ $t('view.ticket.field.status') }}</span>
          <MultiSelectGeneric
            :modelValue="filter.status"
            :options="statusOptions"
            optionLabel="label"
            optionValue="value"
            :placeholder="$t('view.ticket.placeholder.status')"
            :showClear="true"
            @update:modelValue="filter.status = $event"
          />
        </div>
        <div class="form-field">
          <span class="title-text">{{ $t('view.ticket.field.type') }}</span>
          <MultiSelectGeneric
            :modelValue="filter.type"
            :options="typeOptions"
            optionLabel="label"
            optionValue="value"
            :placeholder="$t('view.ticket.placeholder.type')"
            :showClear="true"
            @update:modelValue="filter.type = $event"
          />
        </div>
        <div class="form-field">
          <span class="title-text">{{ $t('view.ticket.field.keyword') }}</span>
          <InputTextGeneric
            v-model="filter.keyword"
            :placeholder="$t('view.ticket.placeholder.keyword')"
          />
        </div>
      </template>

      <template #actions-right>
        <ButtonGeneric variant="main" icon="bi-search" type="submit" :title="$t('common.btn.search')" />
        <ButtonGeneric variant="dark" icon="bi-x-circle" class="ml-2" :title="$t('view.ticket.btn.resetFilter')" @click="onClear" />
      </template>
    </SearchBarGeneric>

    <div class="mt-2">
      <BaseDataTable
        :items="dataList"
        :totalRecords="total"
        :first="skip"
        :columns="columns"
        :perPage="take"
        :showColumnSettings="true"
        :emptyMessage="emptyMessage"
        @page="handlePageChange"
        @sort="handleSortChange"
      >
        <template #ticketNoTemplate="{ data }">
          <span>{{ data.ticketNo }}</span>
          <span v-if="data.hasNewMessage" class="new-msg-badge">{{ $t('view.ticket.field.newMsg') }}</span>
        </template>

        <template #typeTemplate="{ data }">
          <ticketTypeBadge :type="data.type" />
        </template>

        <template #statusTemplate="{ data }">
          <ticketStatusBadge :statusId="data.statusId" :fallback="data.statusNameTh" />
        </template>

        <template #deployTemplate="{ data }">
          <ticketDeployBadge :deployStatus="data.deployStatus" />
        </template>

        <template #actionTemplate="{ data }">
          <ButtonGeneric
            variant="green"
            icon="bi-eye"
            :title="$t('view.ticket.field.viewDetailNewTab')"
            @click="onViewDetail(data)"
          />
          <ButtonGeneric
            variant="main"
            icon="bi-arrow-repeat"
            class="ml-1"
            :title="$t('view.ticket.field.changeStatus')"
            @click="onOpenStatusModal(data)"
          />
        </template>

        <template #latestAnalysisTemplate="{ data }">
          <span
            class="analysis-cell"
            :class="{ clickable: !!data.latestAnalysis }"
            :title="plainAnalysis(data.latestAnalysis)"
            @click="onViewAnalysis(data)"
          >
            {{ plainAnalysis(data.latestAnalysis) || '-' }}
            <i v-if="data.latestAnalysis" class="bi bi-eye analysis-icon"></i>
          </span>
        </template>
      </BaseDataTable>
    </div>

    <statusChangeModal
      :isShow="statusModal.isShow"
      :ticket="statusModal.ticket"
      @closeModal="statusModal.isShow = false"
      @saved="onStatusSaved"
    />

    <analysisModal
      :isShow="analysisModal.isShow"
      :ticket="analysisModal.ticket"
      @closeModal="analysisModal.isShow = false"
    />
  </div>
</template>

<script>
import { useTicketStore } from '@/stores/modules/api/ticket-store.js'
import dataTablePaging from '@/composables/useDataTablePaging.js'
import { getStatusOptions } from '../constants/ticket-status.js'
import { getTypeOptions } from '../constants/ticket-type.js'

import SearchBarGeneric from '@/components/generic/SearchBarGeneric.vue'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import MultiSelectGeneric from '@/components/prime-vue/MultiSelectGeneric.vue'
import BaseDataTable from '@/components/prime-vue/DataTableWithPaging.vue'

import statusChangeModal from './modal/status-change-modal.vue'
import analysisModal from './modal/analysis-modal.vue'
import { stripMarkdown } from '@/services/utils/markdown.js'
import ticketDashboard from './components/ticket-dashboard.vue'
import ticketStatusBadge from '../components/ticket-status-badge.vue'
import ticketTypeBadge from '../components/ticket-type-badge.vue'
import ticketDeployBadge from '../components/ticket-deploy-badge.vue'

// Default status filter: 1 = open, 2 = in progress (see ticket-status.js)
function defaultFilter() {
  return { status: [1, 2], type: [], keyword: null }
}

export default {
  name: 'TicketManageIndexView',

  components: {
    SearchBarGeneric,
    InputTextGeneric,
    ButtonGeneric,
    MultiSelectGeneric,
    BaseDataTable,
    statusChangeModal,
    analysisModal,
    ticketDashboard,
    ticketStatusBadge,
    ticketTypeBadge,
    ticketDeployBadge
  },

  mixins: [dataTablePaging],

  setup() {
    const ticketStore = useTicketStore()
    return { ticketStore }
  },

  data() {
    return {
      dataList: [],
      total: 0,
      filter: defaultFilter(),
      searchedStatus: defaultFilter().status,
      statusModal: {
        isShow: false,
        ticket: {}
      },
      analysisModal: {
        isShow: false,
        ticket: {}
      }
    }
  },

  computed: {
    typeOptions() {
      return getTypeOptions(this.$t)
    },

    statusOptions() {
      return getStatusOptions(this.$t)
    },

    emptyMessage() {
      return this.searchedStatus?.length ? this.$t('view.ticket.emptyFiltered') : null
    },

    columns() {
      return [
        { field: 'action', header: this.$t('common.field.action'), width: '110px', align: 'center', sortable: false },
        { field: 'ticketNo', header: this.$t('view.ticket.field.ticketNo'), minWidth: '100px' },
        { field: 'type', header: this.$t('view.ticket.field.type'), minWidth: '120px', sortable: false },
        { field: 'topicName', header: this.$t('view.ticket.field.topic'), minWidth: '150px' },
        { field: 'title', header: this.$t('view.ticket.field.title'), minWidth: '200px' },
        { field: 'createBy', header: this.$t('view.ticket.field.createBy'), minWidth: '120px' },
        { field: 'status', header: this.$t('view.ticket.field.status'), minWidth: '120px', sortable: false },
        { field: 'deploy', header: this.$t('view.ticket.deploy.title'), minWidth: '130px', sortable: false },
        { field: 'updateDate', header: this.$t('view.ticket.field.updateDate'), minWidth: '140px', format: 'datetime' },
        { field: 'latestAnalysis', header: this.$t('view.ticket.field.latestAnalysis'), minWidth: '200px', sortable: false },
        { field: 'createDate', header: this.$t('view.ticket.field.createDate'), minWidth: '120px', format: 'datetime' }
      ]
    }
  },

  mounted() {
    this.fetchData()
  },

  methods: {
    async fetchData() {
      const status = this.filter.status?.length ? this.filter.status : undefined
      this.searchedStatus = status || []
      const res = await this.ticketStore.searchTickets({
        take: this.take,
        skip: this.skip,
        sort: this.sort,
        status,
        type: this.filter.type?.length ? this.filter.type : undefined,
        keyword: this.filter.keyword || undefined
      })
      if (res) {
        this.dataList = res.data
        this.total = res.total
      }
    },

    onSearch() {
      this.resetPaging()
    },

    onClear() {
      this.filter = defaultFilter()
      this.resetPaging()
    },

    onViewDetail(ticket) {
      window.open(
        this.$router.resolve({ name: 'ticket-manage-detail', params: { id: ticket.id } }).href,
        '_blank',
        'noopener'
      )
    },

    onOpenStatusModal(row) {
      this.statusModal = { isShow: true, ticket: { ...row } }
    },

    onStatusSaved() {
      this.statusModal.isShow = false
      this.fetchData()
    },

    plainAnalysis(text) {
      return stripMarkdown(text)
    },

    onViewAnalysis(data) {
      if (!data.latestAnalysis) return
      this.analysisModal.ticket = data
      this.analysisModal.isShow = true
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';
@import '@/assets/scss/responsive-style/web';

.mt-2 {
  margin-top: var(--sp-sm);
}

.new-msg-badge {
  display: inline-block;
  margin-left: var(--sp-sm);
  padding: 1px var(--sp-sm);
  background: var(--base-red);
  color: var(--color-card-bg);
  font-size: var(--fs-sm);
  font-weight: 700;
  border-radius: var(--radius-sm);
}

.analysis-cell {
  display: inline-block;
  max-width: 240px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: middle;

  &.clickable {
    cursor: pointer;
    color: var(--base-font-color);
  }
}

.analysis-icon {
  margin-left: var(--sp-xs);
  font-size: var(--fs-sm);
}
</style>
