<!--
  CheckboxGeneric — wrap PrimeVue Checkbox
  รองรับทั้ง binary mode (true/false) และ array mode (push value)

  ⚠️ Controlled component — ไม่มี internal state
  component นี้ไม่เก็บค่าเอง แต่ bind `modelValue` ตรงจาก parent และ emit
  `update:modelValue` ต่อทุกครั้งที่ผู้ใช้กด parent ต้องรับค่าที่ emit มาเขียนกลับเข้า
  v-model/modelValue เองเสมอ ไม่งั้น checkbox จะไม่เปลี่ยนสถานะที่ UI
  เมื่อ parent เป็นคนเปลี่ยนค่า (programmatic) component จะไม่ emit ซ้ำกลับไปหา parent

  ตัวอย่างการใช้งาน:
  Binary mode (default):
  <CheckboxGeneric v-model="form.isActive" label="เปิดใช้งาน" />

  Array mode (checklist):
  <CheckboxGeneric
    v-model="form.selectedIds"
    :value="item.id"
    :binary="false"
    :label="item.name"
  />

  Disabled:
  <CheckboxGeneric v-model="form.isLocked" label="ล็อค" :disabled="true" />

  Props:
    modelValue — v-model (Boolean เมื่อ binary=true, Array เมื่อ binary=false)
    value      — value ที่ push เข้า array (ใช้เมื่อ binary=false)
    binary     — true/false mode (default: true)
    label      — label text ที่แสดงข้างๆ checkbox
    disabled   — disable checkbox
    disabledReason — เหตุผลที่ล็อก แสดงใต้ตัวเลือกเฉพาะเมื่อ disabled

  Emits: update:modelValue
-->
<template>
  <div class="checkbox-wrapper" :class="{ 'has-reason': showReason }">
    <Checkbox
      :modelValue="modelValue"
      :value="value"
      :binary="binary"
      :disabled="disabled"
      :inputId="inputId"
      :pt="inputPt"
      @update:modelValue="$emit('update:modelValue', $event)"
    />
    <label v-if="label" :for="inputId" class="checkbox-label" :class="{ 'is-disabled': disabled }">
      {{ label }}
    </label>
    <p v-if="showReason" :id="reasonId" class="checkbox-reason">{{ disabledReason }}</p>
  </div>
</template>

<script>
import Checkbox from 'primevue/checkbox'

let _uid = 0

export default {
  name: 'CheckboxGeneric',

  components: {
    Checkbox
  },

  props: {
    modelValue: {
      default: false
    },
    value: {
      default: null
    },
    binary: {
      type: Boolean,
      default: true
    },
    label: {
      type: String,
      default: ''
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
      inputId: `checkbox-generic-${_uid}`
    }
  },

  computed: {
    showReason() {
      return this.disabled && !!this.disabledReason
    },

    reasonId() {
      return `${this.inputId}-reason`
    },

    inputPt() {
      return { input: { 'aria-describedby': this.showReason ? this.reasonId : undefined } }
    }
  }
}
</script>

<style lang="scss" scoped>
.checkbox-wrapper {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-sm);

  .checkbox-label {
    margin: 0;
    cursor: pointer;
    font-size: var(--fs-base);
    line-height: var(--lh-sm);
    user-select: none;

    &.is-disabled {
      color: var(--base-sub-color);
      opacity: 0.75;
      cursor: not-allowed;
    }
  }

  // grid ให้เหตุผลลงบรรทัดใต้กล่อง+label โดยไม่ต้องห่อ element เพิ่ม
  &.has-reason {
    display: inline-grid;
    grid-template-columns: auto 1fr;
    row-gap: var(--sp-xs);
  }

  .checkbox-reason {
    grid-column: 1 / -1;
    margin: 0;
    font-size: var(--fs-base);
    line-height: var(--lh-sm);
    color: var(--base-sub-color);
  }
}

:deep(.p-checkbox) {
  .p-checkbox-box {
    border-radius: var(--radius-sm);

    &.p-highlight {
      background: var(--base-font-color);
      border-color: var(--base-font-color);
    }

    &:not(.p-disabled):hover {
      border-color: var(--base-font-color);
    }
  }

  &:not(.p-checkbox-disabled) .p-checkbox-box.p-focus {
    box-shadow: none;
    border-color: var(--base-font-color);
  }
}
</style>
