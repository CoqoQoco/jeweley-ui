<template>
  <modal
    :showModal="isShow"
    @closeModal="$emit('closeModal')"
    width="640px"
    :clickToClose="true"
    :isShowActionPart="true"
    headerVariant="main"
  >
    <template #title>
      <span class="title-text-lg d-block">{{ $t('view.ticket.field.latestAnalysis') }}</span>
    </template>

    <template #content>
      <div>
        <div class="mb-3">
          <div class="ticket-ref">{{ ticket.ticketNo }} — {{ ticket.title }}</div>
        </div>

        <div v-if="ticket.latestAnalysis" class="analysis-text-box">
          <MarkdownViewGeneric
            :text="ticket.latestAnalysis"
            :loadSummaries="loadSummaries"
            :summaryRoute="ticketRoute"
            maxHeight="400px"
          >
            <template #summary="{ summary }">
              <div class="summary-title">{{ summary.title }}</div>
              <ticketStatusBadge :statusId="summary.statusId" />
              <ticketDeployBadge class="ml-1" :deployStatus="summary.deployStatus || 'none'" />
            </template>
          </MarkdownViewGeneric>
        </div>
        <div v-else class="analysis-empty">{{ $t('view.ticket.thread.empty') }}</div>
      </div>
    </template>

    <template #action>
      <ButtonGeneric
        variant="outline"
        :label="$t('common.btn.close')"
        @click="$emit('closeModal')"
      />
    </template>
  </modal>
</template>

<script>
import { defineAsyncComponent } from 'vue'

import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import MarkdownViewGeneric from '@/components/generic/MarkdownViewGeneric.vue'
import { useTicketStore } from '@/stores/modules/api/ticket-store.js'
import ticketStatusBadge from '../../components/ticket-status-badge.vue'
import ticketDeployBadge from '../../components/ticket-deploy-badge.vue'

const modal = defineAsyncComponent(() => import('@/components/modal/modal-view.vue'))

export default {
  name: 'AnalysisModal',

  components: {
    modal,
    ButtonGeneric,
    MarkdownViewGeneric,
    ticketStatusBadge,
    ticketDeployBadge
  },

  props: {
    isShow: {
      type: Boolean,
      default: false
    },
    ticket: {
      type: Object,
      default: () => ({})
    }
  },

  emits: ['closeModal'],

  setup() {
    return { ticketStore: useTicketStore() }
  },

  methods: {
    ticketRoute(ticket) {
      return { name: 'ticket-manage-detail', params: { id: ticket.id } }
    },

    loadSummaries(ticketNos) {
      return this.ticketStore.fetchTicketSummaries(ticketNos)
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';
@import '@/assets/scss/responsive-style/web';

.summary-title {
  font-weight: 600;
  margin-bottom: var(--sp-xs);
}

.ticket-ref {
  font-weight: 600;
  color: var(--base-font-color);
  font-size: var(--fs-base);
  padding: var(--sp-sm) var(--sp-md);
  background: var(--color-highlight-bg);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
}

.analysis-text-box {
  padding: var(--sp-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-card-bg);
}

.analysis-empty {
  color: var(--base-font-color);
  font-size: var(--fs-base);
  opacity: 0.6;
  padding: var(--sp-md);
  text-align: center;
}
</style>
