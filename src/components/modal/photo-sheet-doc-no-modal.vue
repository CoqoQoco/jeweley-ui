<template>
  <modal :showModal="modelValue" width="480px" headerVariant="main" :isShowActionPart="true" @closeModal="onCancel">
    <template #title>
      <span class="title-text-lg">
        <i class="bi bi-images mr-2"></i>{{ $t('view.sale.photoSheetDialog.title') }}
      </span>
    </template>
    <template #content>
      <div class="form-group">
        <span class="title-text">{{ $t('view.sale.photoSheetDialog.docNoLabel') }}</span>
        <InputTextGeneric
          ref="docNoInput"
          v-model="docNo"
          class="mt-1"
          :bgInput="true"
          :placeholder="$t('view.sale.photoSheetDialog.docNoLabel')"
          @keyup.enter="onConfirm"
        />
      </div>
      <div v-if="docNoPrefix" class="per-page-hint mt-1">
        {{ $t('view.sale.photoSheetDialog.prefixHint', { prefix: docNoPrefix.trim().replace(/:$/, '') }) }}
      </div>
      <div class="form-group mt-3">
        <span class="title-text">{{ $t('view.sale.photoSheetDialog.perPageLabel') }}</span>
        <div class="mt-1">
          <ToggleGroupGeneric
            v-model="perPage"
            :options="perPageToggleOptions"
            :ariaLabel="$t('view.sale.photoSheetDialog.perPageLabel')"
          />
        </div>
        <div class="per-page-hint mt-1">
          {{ $t('view.sale.photoSheetDialog.layoutHint', { cols: currentLayout.cols, rows: currentLayout.rows }) }}
        </div>
      </div>
      <div class="notice-box mt-3">
        <i class="bi bi-info-circle mr-1"></i>
        {{ $t('view.sale.photoSheetDialog.hint') }}
      </div>
    </template>
    <template #action>
      <ButtonGeneric
        variant="main"
        icon="bi-file-earmark-pdf"
        :label="$t('view.sale.photoSheetDialog.confirm')"
        class="mr-2"
        @click="onConfirm"
      />
      <ButtonGeneric
        variant="outline"
        icon="bi-x-circle"
        :label="$t('view.sale.photoSheetDialog.cancel')"
        @click="onCancel"
      />
    </template>
  </modal>
</template>

<script>
import { defineAsyncComponent } from 'vue'

import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import ToggleGroupGeneric from '@/components/generic/ToggleGroupGeneric.vue'
import { normalizeDocNo } from '@/services/helper/pdf/photo-sheet/photo-sheet-doc-no.js'
import { findPhotoSheetLayout } from '@/services/helper/pdf/photo-sheet/photo-sheet-pdf-builder.js'

const modal = defineAsyncComponent(() => import('@/components/modal/modal-view.vue'))

export default {
  name: 'PhotoSheetDocNoModal',

  components: {
    modal,
    ButtonGeneric,
    InputTextGeneric,
    ToggleGroupGeneric
  },

  props: {
    modelValue: {
      type: Boolean,
      default: false
    },
    defaultDocNo: {
      type: String,
      default: ''
    },
    perPageOptions: {
      type: Array,
      default: () => [12, 16, 20, 30, 42]
    },
    docNoPrefix: {
      type: String,
      default: ''
    },
    defaultPerPage: {
      type: Number,
      default: 16
    }
  },

  emits: ['update:modelValue', 'confirm'],

  data() {
    return {
      docNo: this.defaultDocNo || '',
      perPage: this.defaultPerPage
    }
  },

  computed: {
    perPageToggleOptions() {
      return this.perPageOptions.map((n) => ({ value: n, label: this.$t('view.sale.photoSheetDialog.perPageOption', { n }) }))
    },

    currentLayout() {
      return findPhotoSheetLayout(this.perPage)
    }
  },

  watch: {
    modelValue(val) {
      if (val) {
        this.docNo = this.defaultDocNo || ''
        this.perPage = this.defaultPerPage
        this.focusDocNo()
      }
    }
  },

  methods: {
    focusDocNo(retry = 5) {
      this.$nextTick(() => {
        const input = this.$refs.docNoInput?.$el?.querySelector?.('input')
        if (input) {
          input.focus()
          input.select()
        } else if (retry > 0) {
          setTimeout(() => this.focusDocNo(retry - 1), 50)
        }
      })
    },

    cleanDocNo() {
      const value = normalizeDocNo(this.docNo)
      const prefix = this.docNoPrefix.trim().replace(/:\s*$/, '')
      if (!prefix) return value
      const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
      return value.replace(new RegExp(`^${escaped}\\s*:?\\s*`, 'i'), '').trim()
    },

    onConfirm() {
      this.$emit('confirm', this.cleanDocNo(), { perPage: this.perPage })
      this.$emit('update:modelValue', false)
    },

    onCancel() {
      this.$emit('update:modelValue', false)
    }
  }
}
</script>

<style lang="scss" scoped>
.title-text-lg {
  font-size: 1.2rem;
  font-weight: bold;
  color: var(--base-font-color);
  display: flex;
  align-items: center;
}

.per-page-hint {
  font-size: var(--fs-sm);
  color: var(--base-sub-color);
}

.notice-box {
  font-size: var(--fs-sm);
  color: var(--base-sub-color);
  background: var(--color-highlight-bg);
  padding: var(--sp-sm) var(--sp-md);
  border-radius: var(--radius-sm);
}
</style>
