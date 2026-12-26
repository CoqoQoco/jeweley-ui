<template>
  <SectionCardGeneric
    class="received-card"
    headerStyle="legend"
    accent="main"
    icon="bi-list-check"
    :title="title"
  >
    <div v-if="message" class="received-message" role="status">
      <i class="bi bi-check-circle-fill"></i>
      <span>{{ message }}</span>
    </div>
    <div v-for="(row, index) in rows" :key="index" class="received-row">
      <span>{{ row.method }}</span>
      <span class="received-amount">{{ row.amount }}</span>
    </div>
  </SectionCardGeneric>
</template>

<script>
import SectionCardGeneric from '@/components/generic/SectionCardGeneric.vue'

export default {
  name: 'PaymentReceivedSummary',

  components: {
    SectionCardGeneric
  },

  props: {
    title: {
      type: String,
      required: true
    },
    message: {
      type: String,
      default: ''
    },
    rows: {
      type: Array,
      default: () => []
    }
  }
}
</script>

<style lang="scss" scoped>
// legend คร่อมขอบบน เลื่อนมาถึงแล้วหัวต้องไม่ถูกตัด
.received-card {
  scroll-margin-top: var(--sp-2xl);
}

.received-message {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-sm);
  margin-bottom: var(--sp-sm);
  color: var(--base-green);
  font-weight: 600;
}

.received-row {
  display: flex;
  justify-content: space-between;
  gap: var(--sp-md);
}

.received-amount {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
</style>
