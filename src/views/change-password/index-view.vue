<template>
  <div class="change-password-page">
    <SectionCardGeneric
      class="change-password-page__card"
      headerStyle="filled"
      icon="bi-shield-lock"
      :title="title"
    >
      <template #header-actions>
        <ButtonGeneric
          v-if="!isForced"
          variant="outline"
          icon="bi-arrow-left"
          :title="$t('view.account.changePassword.back')"
          :aria-label="$t('view.account.changePassword.back')"
          @click="onBack"
        />
        <ButtonGeneric
          variant="outline"
          icon="bi-box-arrow-right"
          :title="$t('common.btn.logout')"
          :aria-label="$t('common.btn.logout')"
          @click="onLogout"
        />
      </template>

      <p v-if="isForced" class="change-password-page__hint">
        {{ $t('view.account.changePassword.forcedHint') }}
      </p>
      <ChangePasswordForm :temporary="isForced" @success="onSuccess" />
    </SectionCardGeneric>
  </div>
</template>

<script>
import { useAuthStore } from '@/stores/modules/authen/authen-store.js'
import { resolveAfterPasswordChange } from '@/router/password-gate.js'

import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import SectionCardGeneric from '@/components/generic/SectionCardGeneric.vue'
import ChangePasswordForm from '@/components/account/change-password-form.vue'

export default {
  name: 'ChangePasswordView',

  components: { ButtonGeneric, SectionCardGeneric, ChangePasswordForm },

  setup() {
    const authStore = useAuthStore()
    return { authStore }
  },

  data() {
    // จำไว้ตอนเปิดหน้า กันหัวข้อสลับระหว่าง popup สำเร็จ (flag ถูกล้างแล้ว)
    return { isForced: this.authStore.mustChangePassword }
  },

  computed: {
    title() {
      const key = this.isForced ? 'forcedTitle' : 'title'
      return this.$t(`view.account.changePassword.${key}`)
    }
  },

  watch: {
    'authStore.mustChangePassword'(value) {
      if (value) this.isForced = true
    }
  },

  async created() {
    if (await this.authStore.releaseForcedPasswordIfCleared()) {
      this.$router.replace(resolveAfterPasswordChange(this.$route.query.redirect))
    }
  },

  methods: {
    onSuccess() {
      this.$router.push(resolveAfterPasswordChange(this.$route.query.redirect))
    },
    onBack() {
      if (window.history.state?.back) this.$router.back()
      else this.$router.push('/dashboard')
    },
    async onLogout() {
      await this.authStore.logout()
      this.$router.push('/login')
    }
  }
}
</script>

<style lang="scss" scoped>
.change-password-page {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: var(--sp-2xl) var(--sp-lg);
  padding-bottom: calc(var(--sp-2xl) + env(safe-area-inset-bottom, 0px));

  &__card {
    width: 100%;
    max-width: 560px;
    height: fit-content;

    :deep(.section-card-body) {
      padding: var(--sp-xl);
    }
  }

  &__hint {
    color: var(--base-sub-color);
    margin-bottom: var(--sp-lg);
  }
}

// เป้าแตะ ≥44px บนมือถือ (เฉพาะหน้านี้)
@media (max-width: 600px) {
  .change-password-page {
    :deep(.input-password-group input),
    :deep(.password-toggle),
    :deep(.filled-actions .btn),
    :deep(.change-password-form__actions .btn) {
      min-height: 44px;
    }

    :deep(.password-toggle),
    :deep(.filled-actions .btn) {
      min-width: 44px;
    }

    :deep(.change-password-form__actions .btn) {
      width: 100%;
    }
  }
}
</style>
