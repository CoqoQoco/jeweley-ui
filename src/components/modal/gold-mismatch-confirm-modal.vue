<template>
  <modal
    :showModal="isShow"
    width="640px"
    headerVariant="main"
    :isShowActionPart="true"
    @closeModal="$emit('edit')"
  >
    <template #title>
      <span class="title-text-lg d-block">
        <i class="bi bi-exclamation-triangle-fill"></i>
        {{
          $t(`view.receiptStock.product.goldMismatch.${allUnchecked ? 'uncheckedTitle' : 'title'}`)
        }}
      </span>
    </template>

    <template #content>
      <p class="intro">
        {{ $t('view.receiptStock.product.goldMismatch.intro', { count: rows.length }) }}
      </p>

      <div v-for="row in rows" :key="row.key" class="mismatch-box">
        <div class="mismatch-label">{{ row.label }}</div>
        <p v-for="(text, idx) in row.warnings" :key="`w-${idx}`" class="mismatch-warning">
          {{ text }}
        </p>
        <p v-for="(text, idx) in row.consequences" :key="`c-${idx}`" class="mismatch-consequence">
          {{ text }}
        </p>
      </div>

      <p v-if="!allUnchecked" class="note">
        {{ $t('view.receiptStock.product.goldMismatch.planWrongNote') }}
      </p>
    </template>

    <template #action>
      <ButtonGeneric
        ref="backButton"
        variant="main"
        icon="bi-pencil"
        :label="$t('view.receiptStock.product.goldMismatch.backToEdit')"
        @click="$emit('edit')"
      />
      <ButtonGeneric
        variant="outline"
        icon="bi-check2"
        class="ml-2"
        :label="
          $t(
            `view.receiptStock.product.goldMismatch.${
              allUnchecked ? 'confirmUnchecked' : 'confirmContinue'
            }`
          )
        "
        @click="$emit('confirm')"
      />
    </template>
  </modal>
</template>

<script>
import { defineAsyncComponent } from 'vue'

import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'

const modal = defineAsyncComponent(() => import('@/components/modal/modal-view.vue'))

export default {
  name: 'GoldMismatchConfirmModal',

  components: { modal, ButtonGeneric },

  props: {
    isShow: {
      type: Boolean,
      default: false
    },
    // [{ key, label, warnings: [text], consequences: [text], uncheckedOnly }]
    rows: {
      type: Array,
      default: () => []
    }
  },

  emits: ['edit', 'confirm'],

  computed: {
    allUnchecked() {
      return this.rows.length > 0 && this.rows.every((row) => row.uncheckedOnly)
    }
  },

  watch: {
    async isShow(show) {
      if (!show) return
      await this.$nextTick()
      this.$refs.backButton?.$el.focus()
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';

.intro {
  margin: 0 0 var(--sp-lg);
  color: var(--base-font-color);
  font-weight: 600;
}

.mismatch-box {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-highlight-bg);
  padding: var(--sp-lg);
  margin-bottom: var(--sp-md);
}

.mismatch-label {
  font-weight: 600;
  margin-bottom: var(--sp-xs);
}

.mismatch-warning,
.mismatch-consequence {
  margin: 0;
  font-size: var(--fs-base);
  line-height: var(--lh-md);
}

.mismatch-warning {
  color: var(--color-red-text);
  font-weight: 600;
}

.note {
  margin: 0;
  color: var(--base-sub-color);
}
</style>
