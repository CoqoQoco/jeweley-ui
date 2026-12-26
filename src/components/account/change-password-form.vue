<template>
  <form class="change-password-form" novalidate @submit.prevent="onSubmit">
    <FormFieldGeneric
      :label="currentLabel"
      :required="true"
      :error="errors.currentPassword"
      :inputId="`${idPrefix}-current`"
    >
      <InputTextGeneric
        :id="`${idPrefix}-current`"
        v-model="form.currentPassword"
        type="password"
        autocomplete="current-password"
        @update:modelValue="errors.currentPassword = ''"
      />
    </FormFieldGeneric>

    <div class="change-password-form__group">
      <FormFieldGeneric
        :label="$t('view.account.changePassword.newPassword')"
        :required="true"
        :error="errors.newPassword"
        :inputId="`${idPrefix}-new`"
      >
        <InputTextGeneric
          :id="`${idPrefix}-new`"
          v-model="form.newPassword"
          type="password"
          autocomplete="new-password"
          @update:modelValue="errors.newPassword = ''"
        />
      </FormFieldGeneric>
      <PasswordRulesGeneric :password="form.newPassword" :columns="2" />
    </div>

    <div class="change-password-form__group">
      <FormFieldGeneric
        :label="$t('view.account.changePassword.confirmPassword')"
        :required="true"
        :error="errors.confirmPassword"
        :inputId="`${idPrefix}-confirm`"
      >
        <InputTextGeneric
          :id="`${idPrefix}-confirm`"
          v-model="form.confirmPassword"
          type="password"
          autocomplete="new-password"
          @update:modelValue="errors.confirmPassword = ''"
        />
      </FormFieldGeneric>

      <PasswordRulesGeneric
        :password="form.newPassword"
        :confirmPassword="form.confirmPassword"
        :showRules="false"
      />
    </div>

    <div class="change-password-form__actions">
      <ButtonGeneric
        type="submit"
        variant="main"
        icon="bi-save"
        :label="$t('view.account.changePassword.submit')"
        :loading="isSaving"
        :disabled="isSaving"
      />
    </div>
  </form>
</template>

<script>
import { useAuthStore } from '@/stores/modules/authen/authen-store.js'
import { success } from '@/services/alert/sweetAlerts.js'
import { isPasswordValid } from '@/services/helper/password-rules.js'

import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import FormFieldGeneric from '@/components/generic/FormFieldGeneric.vue'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import PasswordRulesGeneric from '@/components/generic/PasswordRulesGeneric.vue'

const emptyForm = () => ({ currentPassword: '', newPassword: '', confirmPassword: '' })

export default {
  name: 'ChangePasswordForm',

  components: { ButtonGeneric, FormFieldGeneric, InputTextGeneric, PasswordRulesGeneric },

  props: {
    idPrefix: { type: String, default: 'change-password' },
    temporary: { type: Boolean, default: false }
  },

  emits: ['success'],

  setup() {
    const authStore = useAuthStore()
    return { authStore }
  },

  data() {
    return {
      form: emptyForm(),
      errors: emptyForm(),
      isSaving: false
    }
  },

  computed: {
    currentLabel() {
      const key = this.temporary ? 'temporaryPassword' : 'currentPassword'
      return this.$t(`view.account.changePassword.${key}`)
    }
  },

  methods: {
    validate() {
      const { currentPassword, newPassword, confirmPassword } = this.form
      const t = (key) => this.$t(`view.account.changePassword.${key}`)
      const errors = emptyForm()

      if (!currentPassword) errors.currentPassword = t('currentRequired')
      if (!newPassword) errors.newPassword = t('newRequired')
      else if (!isPasswordValid(newPassword)) errors.newPassword = t('newInvalid')
      if (!confirmPassword) errors.confirmPassword = t('confirmRequired')
      else if (confirmPassword !== newPassword) errors.confirmPassword = t('confirmMismatch')

      this.errors = errors
      return !Object.values(errors).some(Boolean)
    },

    focusFirstError() {
      this.$nextTick(() => {
        const input = this.$el.querySelector('.form-field--invalid input')
        input?.focus()
        input?.scrollIntoView?.({ block: 'center' })
      })
    },

    async onSubmit() {
      if (this.isSaving) return
      if (!this.validate()) {
        this.focusFirstError()
        return
      }

      this.isSaving = true
      const { currentPassword, newPassword } = this.form
      const result = await this.authStore
        .changeMyPassword({ currentPassword, newPassword })
        .finally(() => {
          this.isSaving = false
        })

      if (result.wrongCurrentPassword) {
        const key = this.temporary ? 'temporaryWrong' : 'currentWrong'
        this.errors.currentPassword = this.$t(`view.account.changePassword.${key}`)
        this.focusFirstError()
        return
      }

      if (result.changed) {
        this.form = emptyForm()
        success('', this.$t('view.account.changePassword.success'), () => this.$emit('success'))
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.change-password-form {
  > .form-field,
  &__group {
    margin-bottom: var(--sp-lg);
  }

  &__actions {
    display: flex;
    justify-content: flex-end;
    margin-top: var(--sp-lg);
  }
}
</style>
