<template>
  <span class="reset-password-action">
    <ButtonGeneric
      ref="trigger"
      variant="outline"
      icon="bi-key"
      :label="$t('view.account.resetPassword.button')"
      :loading="isBusy"
      :disabled="isBusy || !!temporaryPassword"
      @click="onReset"
    />

    <modal
      :showModal="!!temporaryPassword"
      width="430px"
      headerVariant="main"
      :clickToClose="false"
      :isShowActionPart="true"
      @closeModal="onClose"
    >
      <template #title>
        <span class="title-text-lg d-block">{{ $t('view.account.resetPassword.resultTitle') }}</span>
      </template>
      <template #content>
        <div ref="content" @vue:mounted="activateFocusTrap">
          <div>
            {{ $t('view.account.resetPassword.temporaryOf') }} <strong>{{ username }}</strong>
          </div>
          <div ref="passwordText" class="reset-password-action__password">{{ temporaryPassword }}</div>
          <div class="reset-password-action__copy">
            <CopyButtonGeneric
              ref="copy"
              :value="temporaryPassword"
              :label="$t('view.account.resetPassword.copy')"
              @copied="focusCopy"
              @fail="onCopyFail"
            />
          </div>
          <div v-if="copyFailed" class="reset-password-action__fail" role="alert">
            {{ $t('view.account.resetPassword.copyFailed') }}
          </div>
          <p class="reset-password-action__note">{{ $t('view.account.resetPassword.note') }}</p>
        </div>
      </template>
      <template #action>
        <ButtonGeneric variant="main" :label="$t('view.account.resetPassword.done')" @click="onClose" />
      </template>
    </modal>
  </span>
</template>

<script>
import escape from 'lodash/escape'

import { useUserApiStore } from '@/stores/modules/api/user/user-store.js'
import { confirmSubmit } from '@/services/alert/sweetAlerts.js'

import modal from '@/components/modal/modal-view.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import CopyButtonGeneric from '@/components/generic/CopyButtonGeneric.vue'

export default {
  name: 'ResetPasswordAction',

  components: { modal, ButtonGeneric, CopyButtonGeneric },

  props: {
    userId: { type: [Number, String], required: true },
    username: { type: String, required: true }
  },

  setup() {
    const userStore = useUserApiStore()
    return { userStore }
  },

  data() {
    return {
      isBusy: false,
      temporaryPassword: '',
      copyFailed: false
    }
  },

  beforeUnmount() {
    this.deactivateFocusTrap()
    this.temporaryPassword = ''
  },

  methods: {
    onReset() {
      if (this.isBusy || this.temporaryPassword) return
      confirmSubmit(
        this.$t('view.account.resetPassword.confirmMessage'),
        this.$t('view.account.resetPassword.confirmTitle', { username: escape(this.username) }),
        () => this.submit(),
        {
          confirmText: this.$t('view.account.resetPassword.button'),
          cancelText: this.$t('common.btn.cancel')
        }
      )
    },

    async submit() {
      if (this.isBusy || this.temporaryPassword) return
      this.isBusy = true
      const res = await this.userStore
        .fetchForceResetPassword({ id: this.userId, username: this.username })
        .finally(() => {
          this.isBusy = false
        })
      this.copyFailed = false
      this.temporaryPassword = res?.temporaryPassword || ''
    },

    onCopyFail() {
      this.copyFailed = true
      const range = document.createRange()
      range.selectNodeContents(this.$refs.passwordText)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      this.focusCopy()
    },

    focusCopy() {
      this.$refs.copy?.$el.querySelector('button')?.focus()
    },

    // modal กลางไม่ดักโฟกัสให้ — วน Tab ในกล่องและดึงโฟกัสกลับเมื่อหลุดไปหลังกล่อง
    activateFocusTrap() {
      document.addEventListener('keydown', this.onTrapKeydown, true)
      document.addEventListener('focusin', this.onTrapFocusin)
      this.$nextTick(this.focusCopy)
    },

    deactivateFocusTrap() {
      document.removeEventListener('keydown', this.onTrapKeydown, true)
      document.removeEventListener('focusin', this.onTrapFocusin)
    },

    modalBox() {
      const content = this.$refs.content
      return content?.closest('.modal-container') || content
    },

    onTrapKeydown(event) {
      const box = this.modalBox()
      if (event.key !== 'Tab' || !box) return
      const items = [...box.querySelectorAll('button:not([disabled])')]
      if (!items.length) return
      event.preventDefault()
      const index = items.indexOf(document.activeElement)
      const step = event.shiftKey ? -1 : 1
      const next = index === -1 ? 0 : (index + step + items.length) % items.length
      items[next].focus()
    },

    // ตรวจทีหลัง 1 tick — CopyButtonGeneric ใช้ textarea ชั่วคราวนอกกล่องตอนคัดลอกแบบสำรอง
    onTrapFocusin() {
      setTimeout(() => {
        const box = this.modalBox()
        if (this.temporaryPassword && box && !box.contains(document.activeElement)) this.focusCopy()
      })
    },

    onClose() {
      if (!this.temporaryPassword) return
      this.deactivateFocusTrap()
      this.temporaryPassword = ''
      this.copyFailed = false
      this.$nextTick(() => this.$refs.trigger?.$el.focus())
    }
  }
}
</script>

<style lang="scss" scoped>
.reset-password-action {
  &__password {
    font-family: monospace;
    font-size: var(--fs-xl);
    font-weight: 700;
    text-align: center;
    overflow-wrap: anywhere;
    user-select: all;
    background: var(--color-highlight-bg);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    padding: var(--sp-md);
    margin: var(--sp-md) 0;
  }

  &__copy {
    text-align: center;
  }

  &__fail {
    color: var(--base-font-color);
    margin-top: var(--sp-sm);
  }

  &__note {
    margin: var(--sp-md) 0 0;
  }
}
</style>
