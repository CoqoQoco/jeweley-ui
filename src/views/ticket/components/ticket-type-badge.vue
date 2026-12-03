<template>
  <span v-if="meta" :class="['type-badge', meta.cssClass]">{{ $t(meta.i18nKey) }}</span>
  <span v-else>-</span>
</template>

<script>
import { getTicketTypeMeta } from '../constants/ticket-type.js'

export default {
  name: 'TicketTypeBadge',

  props: {
    type: {
      type: [Number, String],
      default: null
    }
  },

  computed: {
    meta() {
      return getTicketTypeMeta(this.type)
    }
  }
}
</script>

<style lang="scss" scoped>
.type-badge {
  display: inline-block;
  padding: var(--sp-xs) var(--sp-sm);
  border-radius: var(--radius-sm);
  font-size: var(--fs-sm);
  font-weight: 600;

  &.type-bug {
    background: var(--color-highlight-bg);
    color: var(--base-font-color);
  }

  &.type-feature {
    background: var(--color-green-bg);
    color: var(--base-green);
  }

  &.type-audit {
    background: var(--color-red-bg);
    color: var(--color-red-text);
  }
}
</style>
