<template>
  <SectionCardGeneric
    :title="$t('view.production.goldLossTang.returnedTitle')"
    icon="bi-box-arrow-in-down"
    accent="green"
    headerStyle="legend"
  >
    <div class="lines-box">
      <div class="lines-grid">
        <div class="lines-row lines-row--base">
          <span class="row-label title-text">{{ $t('view.production.goldLossTang.baseFromJobs') }} ({{ $t('common.field.weight') }})</span>
          <span class="row-weight row-weight--right">{{ fmt2(baseSum) }} {{ $t('view.production.goldLossTang.weightUnit') }}</span>
          <span class="row-action"></span>
          <span class="row-action"></span>
          <span class="row-action"></span>
        </div>

        <div class="lines-row lines-row--header">
          <span class="row-label title-text">{{ $t('view.production.goldLossTang.lineName') }}</span>
          <span class="row-weight title-text">{{ $t('view.production.goldLossTang.lineWeight') }}</span>
          <span class="row-action title-text row-header-calc">{{ $t('view.production.goldLossTang.countInCalc') }}</span>
          <span class="row-action title-text row-header-calc">{{ $t('view.production.goldLossTang.countInLoss') }}</span>
          <span class="row-action"></span>
        </div>

        <template v-if="lines.length > 0">
          <div v-for="(line, idx) in lines" :key="idx" class="lines-row lines-row--input">
            <AutoCompleteGeneric
              :modelValue="line.name"
              :staticOptions="nameOptions"
              :useStaticList="true"
              optionLabel="name"
              :forceSelection="false"
              :dropdown="true"
              :minLength="0"
              :placeholder="$t('view.production.goldLossTang.lineName')"
              @update:modelValue="onUpdate(idx, 'name', $event)"
            />
            <InputTextGeneric
              :modelValue="line.weight"
              type="number"
              step="0.01"
              :min="0"
              :placeholder="$t('view.production.goldLossTang.lineWeight')"
              @update:modelValue="onUpdate(idx, 'weight', $event)"
            />
            <CheckboxGeneric
              :modelValue="line.countInCalc !== false"
              @update:modelValue="onUpdate(idx, 'countInCalc', $event)"
            />
            <CheckboxGeneric
              :modelValue="line.countInLoss === true"
              :disabled="line.countInCalc === false"
              @update:modelValue="onUpdateCountInLoss(idx, $event)"
            />
            <ButtonGeneric
              variant="red"
              icon="bi-trash"
              @click="onRemove(idx)"
            />
          </div>
        </template>
        <div v-else class="lines-row lines-row--empty">
          <span class="empty-hint">{{ $t('view.production.goldLossTang.noExtraLines') }}</span>
        </div>
      </div>

      <p v-if="hasLockedLossLine" class="lines-locked-note">
        {{ $t('view.production.goldLossTang.countInLossLockedHint') }}
      </p>

      <div class="lines-add">
        <ButtonGeneric
          variant="green"
          icon="bi-plus"
          :label="$t('view.production.goldLossTang.addReturned')"
          @click="onAdd"
        />
      </div>

      <div class="lines-footer">
        <div class="lines-grid">
          <div class="lines-row lines-row--total">
            <span class="row-label title-text">{{ $t('view.production.goldLossTang.totalReturned') }}</span>
            <span class="row-weight row-weight--right total-value">{{ fmt2(total) }} {{ $t('view.production.goldLossTang.weightUnit') }}</span>
            <span class="row-action"></span>
            <span class="row-action"></span>
            <span class="row-action"></span>
          </div>
        </div>
      </div>
    </div>
  </SectionCardGeneric>
</template>

<script>
import SectionCardGeneric from '@/components/generic/SectionCardGeneric.vue'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import CheckboxGeneric from '@/components/prime-vue/CheckboxGeneric.vue'
import AutoCompleteGeneric from '@/components/prime-vue/AutoCompleteGeneric.vue'
import { warning } from '@/services/alert/sweetAlerts.js'

export default {
  name: 'GoldLossTangReturnedLinesSection',

  components: {
    SectionCardGeneric,
    InputTextGeneric,
    ButtonGeneric,
    CheckboxGeneric,
    AutoCompleteGeneric
  },

  props: {
    lines: {
      type: Array,
      default: () => []
    },
    baseSum: {
      type: Number,
      default: 0
    },
    nameOptions: {
      type: Array,
      default: () => []
    }
  },

  emits: ['update:lines'],

  computed: {
    total() {
      const extraSum = this.lines.reduce((sum, l) => sum + (l.countInCalc !== false ? (parseFloat(l.weight) || 0) : 0), 0)
      return this.baseSum + extraSum
    },

    hasLockedLossLine() {
      return this.lines.some((l) => l.countInCalc === false)
    }
  },

  methods: {
    fmt2(val) {
      if (val == null) return '0.00'
      return Number(val).toFixed(2)
    },

    onAdd() {
      this.$emit('update:lines', [...this.lines, { name: '', weight: '', countInCalc: true, countInLoss: false }])
    },

    onRemove(idx) {
      const newLines = this.lines.filter((_, i) => i !== idx)
      this.$emit('update:lines', newLines)
    },

    onUpdateCountInLoss(idx, val) {
      const line = this.lines[idx]
      if (!line) return
      const current = line.countInLoss === true
      if (current === val) return
      const newLines = this.lines.map((l, i) => (i !== idx ? l : { ...l, countInLoss: val }))
      this.$emit('update:lines', newLines)
    },

    onUpdate(idx, field, val) {
      if (field === 'name' && val && typeof val === 'object') {
        val = val.name
      }
      if (field === 'weight') {
        const num = parseFloat(val)
        if (!isNaN(num) && num < 0) {
          warning(this.$t('view.production.goldLossTang.validationWeightPositive'))
          return
        }
      }
      const newLines = this.lines.map((l, i) => {
        if (i !== idx) return l
        return { ...l, [field]: val }
      })
      this.$emit('update:lines', newLines)
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/responsive-style/web';
@import '@/assets/scss/custom-style/standard-form.scss';

.lines-box {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.lines-grid {
  display: grid;
  grid-template-columns: 1fr 140px 44px 44px 44px;
  gap: var(--sp-xs) var(--sp-sm);
  align-items: center;
}

.lines-locked-note {
  margin: var(--sp-sm) 0 0;
  font-size: var(--fs-base);
  color: var(--base-sub-color);
}

.lines-add {
  margin-top: var(--sp-sm);
}

.lines-footer {
  margin-top: auto;
  padding-top: var(--sp-sm);
  border-top: 2px solid var(--color-border);
}

.lines-row {
  display: contents;

  &--base {
    .row-label {
      padding: var(--sp-xs) var(--sp-sm);
      color: var(--base-green);
      background: var(--color-green-bg);
      border-radius: var(--radius-sm);
    }
    .row-weight {
      background: var(--color-green-bg);
      padding: var(--sp-xs) var(--sp-xs) var(--sp-xs) var(--sp-xs);
      border-radius: var(--radius-sm);
      border: 1px solid var(--base-green);
    }
  }

  &--header {
    .row-label,
    .row-weight {
      font-weight: 700;
      color: var(--base-green);
      font-size: var(--fs-sm);
      padding-bottom: var(--sp-xs);
      border-bottom: 1px solid var(--color-border);
    }
  }

  &--input {
    > * {
      width: 100%;
    }
  }

  &--empty {
    grid-column: 1 / -1;
  }

  &--total {
    .row-label {
      padding: var(--sp-xs) 0;
      color: var(--base-font-color);
      padding-top: var(--sp-sm);
    }
    .row-weight {
      padding-top: var(--sp-sm);
    }
    .row-action {
      padding-top: var(--sp-sm);
    }
  }
}

.row-weight {
  text-align: left;

  &--right {
    text-align: right;
    font-weight: 600;
    color: var(--base-green);
    padding-right: var(--sp-xs);
  }
}

.row-action {
  display: flex;
  justify-content: center;
}

.row-header-calc {
  font-weight: 700;
  color: var(--base-green);
  font-size: var(--fs-sm);
  padding-bottom: var(--sp-xs);
  border-bottom: 1px solid var(--color-border);
  justify-content: center;
}

.total-value {
  font-weight: 700;
  color: var(--base-green);
  font-size: var(--fs-lg);
}

.empty-hint {
  display: block;
  text-align: center;
  color: var(--base-font-color);
  opacity: 0.45;
  font-size: var(--fs-sm);
  padding: var(--sp-md) 0;
  grid-column: 1 / -1;
}
</style>
