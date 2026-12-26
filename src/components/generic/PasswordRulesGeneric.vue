<!--
  PasswordRulesGeneric — รายการเช็กกฎรหัสผ่าน (logic อยู่ใน services/helper/password-rules.js)

  ตัวอย่างการใช้งาน:
  <PasswordRulesGeneric :password="form.password" />
  <PasswordRulesGeneric :password="form.newPassword" :confirmPassword="form.confirmPassword" :columns="2" />

  Props:
    password        — รหัสที่กำลังพิมพ์
    confirmPassword — ส่งมา = เพิ่มข้อ "รหัสผ่านตรงกัน" (default null = ไม่แสดง)
    showRules       — false = แสดงเฉพาะข้อ "รหัสผ่านตรงกัน" (ใช้ใต้ช่องยืนยัน)
    columns         — 1 | 2 (≤600px ยุบเป็น 1 เสมอ)

  ช่องที่ยังว่าง = สีกลาง ไม่ตัดสินถูก/ผิด
-->
<template>
  <ul class="password-rules" :class="{ 'password-rules--two': columns === 2 }">
    <li
      v-for="check in items"
      :key="check.key"
      class="password-rules__item"
      :class="check.state"
      :data-rule="check.key"
    >
      <i :class="['bi', icons[check.state]]" aria-hidden="true"></i>
      <span>{{ $t(`view.account.passwordRule.${check.key}`, { chars: allowedChars }) }}</span>
      <span v-if="check.state !== 'neutral'" class="sr-only">
        {{ $t(`view.account.passwordRule.${check.state === 'valid' ? 'passed' : 'failed'}`) }}
      </span>
    </li>
  </ul>
</template>

<script>
import { ALLOWED_SPECIAL_CHARS, checkPassword } from '@/services/helper/password-rules.js'

export default {
  name: 'PasswordRulesGeneric',

  props: {
    password: { type: String, default: '' },
    confirmPassword: { type: String, default: null },
    columns: { type: Number, default: 1 },
    showRules: { type: Boolean, default: true }
  },

  computed: {
    allowedChars() {
      return ALLOWED_SPECIAL_CHARS
    },
    icons() {
      return { neutral: 'bi-circle', valid: 'bi-check-circle', invalid: 'bi-x-circle' }
    },
    items() {
      const stateOf = (typed, isValid) => {
        if (!typed) return 'neutral'
        return isValid ? 'valid' : 'invalid'
      }
      const items = this.showRules
        ? checkPassword(this.password)
            .filter((c) => !c.onlyWhenFailed || !c.isValid)
            .map((c) => ({ key: c.key, state: stateOf(this.password, c.isValid) }))
        : []
      if (this.confirmPassword !== null) {
        items.push({
          key: 'match',
          state: stateOf(this.confirmPassword, this.confirmPassword === this.password)
        })
      }
      return items
    }
  }
}
</script>

<style lang="scss" scoped>
.password-rules {
  list-style: none;
  padding: 0;
  margin: 10px 0 0;
  font-size: 0.85rem;

  &--two {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: var(--sp-lg);

    @media (max-width: 600px) {
      grid-template-columns: 1fr;
    }
  }

  &__item {
    margin: 5px 0;
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .bi {
    font-size: 0.8rem;
  }

  .neutral {
    color: var(--base-sub-color);
  }

  .valid {
    color: var(--base-green);
  }

  .invalid {
    color: var(--base-red);
  }
}
</style>
