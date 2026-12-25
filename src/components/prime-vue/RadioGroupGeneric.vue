<template>
  <div class="radio-group-wrapper" :class="{ 'is-inline': inline }">
    <div
      v-for="option in options"
      :key="getOptionValue(option)"
      class="radio-option"
      :class="{ 'is-inline': inline }"
    >
      <RadioButton
        :inputId="`${groupId}-${getOptionValue(option)}`"
        :value="getOptionValue(option)"
        :modelValue="modelValue"
        :name="groupId"
        :disabled="disabled"
        :pt="inputPt"
        @update:modelValue="$emit('update:modelValue', $event)"
      />
      <label
        :for="`${groupId}-${getOptionValue(option)}`"
        class="radio-label"
        :class="{ 'is-disabled': disabled }"
      >
        {{ getOptionLabel(option) }}
      </label>
    </div>
    <p v-if="showReason" :id="reasonId" class="radio-reason">{{ disabledReason }}</p>
  </div>
</template>

<script>
import RadioButton from 'primevue/radiobutton'

let _uid = 0

export default {
  name: 'RadioGroupGeneric',

  components: {
    RadioButton
  },

  props: {
    modelValue: {
      default: null
    },
    options: {
      type: Array,
      default: () => []
    },
    optionLabel: {
      type: String,
      default: 'label'
    },
    optionValue: {
      type: String,
      default: null
    },
    inline: {
      type: Boolean,
      default: false
    },
    disabled: {
      type: Boolean,
      default: false
    },
    disabledReason: {
      type: String,
      default: ''
    }
  },

  emits: ['update:modelValue'],

  data() {
    _uid++
    return {
      groupId: `radio-group-${_uid}`
    }
  },

  computed: {
    showReason() {
      return this.disabled && !!this.disabledReason
    },

    reasonId() {
      return `${this.groupId}-reason`
    },

    inputPt() {
      return { input: { 'aria-describedby': this.showReason ? this.reasonId : undefined } }
    }
  },

  methods: {
    getOptionLabel(option) {
      if (typeof option === 'object' && option !== null) {
        return option[this.optionLabel] ?? String(option)
      }
      return String(option)
    },

    getOptionValue(option) {
      if (this.optionValue && typeof option === 'object' && option !== null) {
        return option[this.optionValue]
      }
      if (this.optionValue === null && typeof option === 'object' && option !== null) {
        return JSON.stringify(option)
      }
      return option
    }
  }
}
</script>

<style lang="scss" scoped>
.radio-group-wrapper {
  display: flex;
  flex-direction: column;
  gap: var(--sp-xs);

  &.is-inline {
    flex-direction: row;
    flex-wrap: wrap;
    column-gap: var(--sp-md);
    row-gap: var(--sp-xs);
  }
}

.radio-option {
  display: flex;
  align-items: center;
  gap: var(--sp-sm);
}

.radio-label {
  margin: 0;
  cursor: pointer;
  font-size: var(--fs-base);
  line-height: var(--lh-sm);
  user-select: none;
  color: var(--base-font-color);

  &.is-disabled {
    color: var(--base-sub-color);
    opacity: 0.75;
    cursor: not-allowed;
  }
}

.radio-reason {
  margin: 0;
  font-size: var(--fs-base);
  line-height: var(--lh-sm);
  color: var(--base-sub-color);
}

.radio-group-wrapper.is-inline .radio-reason {
  flex-basis: 100%;
}

:deep(.p-radiobutton) {
  .p-radiobutton-box {
    border-color: var(--color-border);

    &:not(.p-disabled):hover {
      border-color: var(--base-font-color);
    }
  }

  &:not(.p-radiobutton-disabled) .p-radiobutton-box.p-focus {
    box-shadow: none;
    border-color: var(--base-font-color);
  }
}
</style>
