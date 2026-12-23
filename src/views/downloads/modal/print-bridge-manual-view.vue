<template>
  <modal
    :showModal="isShow"
    width="900px"
    :fitHeight="true"
    :clickToClose="true"
    @closeModal="$emit('closeModal')"
  >
    <template #title>
      <span class="title-text-lg px-3 pt-3 d-block">{{ $t('view.downloads.manual.title') }}</span>
    </template>

    <template #content>
      <div>
        <h6 class="section-heading">{{ $t('view.downloads.manual.sectionInstall') }}</h6>

        <div class="item-card">
          <div class="item-card-header">
            <span class="step-title">{{ $t('view.downloads.manual.verifyTitle') }}</span>
          </div>
          <div class="item-card-body">
            <p class="step-desc">{{ $t('view.downloads.manual.verifyOpen') }}</p>
            <p class="step-desc">{{ $t('view.downloads.manual.verifyType') }}</p>
            <p class="step-desc">Get-FileHash .\dk</p>
            <p class="step-desc">{{ $t('view.downloads.manual.verifyCompare') }}</p>
            <p v-if="sha256" class="step-desc step-desc--hash">SHA-256: {{ sha256 }}</p>
            <p class="step-desc">{{ $t('view.downloads.manual.verifyMismatch') }}</p>
          </div>
        </div>

        <div class="item-card">
          <div class="item-card-header">
            <span class="step-number">1</span>
            <span class="step-title">{{ $t('view.downloads.manual.step1Title') }}</span>
          </div>
          <div class="item-card-body">
            <p class="step-desc">{{ $t('view.downloads.manual.step1Desc') }}</p>
          </div>
        </div>

        <div class="item-card">
          <div class="item-card-header">
            <span class="step-number">2</span>
            <span class="step-title">{{ $t('view.downloads.manual.step2Title') }}</span>
          </div>
          <div class="item-card-body">
            <p class="step-desc">{{ $t('view.downloads.manual.step2Desc') }}</p>
          </div>
        </div>

        <div class="item-card">
          <div class="item-card-header">
            <span class="step-number">3</span>
            <span class="step-title">{{ $t('view.downloads.manual.step3Title') }}</span>
          </div>
          <div class="item-card-body">
            <p class="step-desc">{{ $t('view.downloads.manual.step3Desc') }}</p>
          </div>
        </div>

        <div class="item-card">
          <div class="item-card-header">
            <span class="step-number">4</span>
            <span class="step-title">{{ $t('view.downloads.manual.step4Title') }}</span>
          </div>
          <div class="item-card-body">
            <p class="step-desc">{{ $t('view.downloads.manual.step4Desc') }}</p>
          </div>
        </div>

        <div class="item-card">
          <div class="item-card-header">
            <span class="step-number">5</span>
            <span class="step-title">{{ $t('view.downloads.manual.step5Title') }}</span>
          </div>
          <div class="item-card-body">
            <p class="step-desc">{{ $t('view.downloads.manual.step5Desc') }}</p>
          </div>
        </div>

        <h6 class="section-heading mt-4">{{ $t('view.downloads.manual.sectionTrouble') }}</h6>

        <div class="item-card">
          <div class="item-card-body">
            <ul class="trouble-list">
              <li class="step-desc">{{ $t('view.downloads.manual.trouble1') }}</li>
              <li class="step-desc">{{ $t('view.downloads.manual.trouble2') }}</li>
              <li class="step-desc">{{ $t('view.downloads.manual.trouble3') }}</li>
              <li class="step-desc">{{ $t('view.downloads.manual.trouble4') }}</li>
              <li class="step-desc">{{ $t('view.downloads.manual.trouble5') }}</li>
              <li class="step-desc">{{ $t('view.downloads.manual.trouble6') }}</li>
            </ul>
          </div>
        </div>

        <h6 class="section-heading mt-4">{{ $t('view.downloads.manual.sectionBarcode') }}</h6>

        <div class="item-card">
          <div class="item-card-header">
            <span class="step-number">1</span>
            <span class="step-title">{{ $t('view.downloads.manual.barcodeStep1Title') }}</span>
          </div>
          <div class="item-card-body">
            <p class="step-desc">{{ $t('view.downloads.manual.barcodeStep1Desc') }}</p>
          </div>
        </div>

        <div class="item-card">
          <div class="item-card-header">
            <span class="step-number">2</span>
            <span class="step-title">{{ $t('view.downloads.manual.barcodeStep2Title') }}</span>
          </div>
          <div class="item-card-body">
            <p class="step-desc">{{ $t('view.downloads.manual.barcodeStep2Desc') }}</p>
          </div>
        </div>

        <div class="item-card">
          <div class="item-card-header">
            <span class="step-number">3</span>
            <span class="step-title">{{ $t('view.downloads.manual.barcodeStep3Title') }}</span>
          </div>
          <div class="item-card-body">
            <p class="step-desc">{{ $t('view.downloads.manual.barcodeStep3Desc') }}</p>
          </div>
        </div>

        <div class="item-card">
          <div class="item-card-header">
            <span class="step-number">4</span>
            <span class="step-title">{{ $t('view.downloads.manual.barcodeStep4Title') }}</span>
          </div>
          <div class="item-card-body">
            <p class="step-desc">{{ $t('view.downloads.manual.barcodeStep4Desc') }}</p>
          </div>
        </div>

        <div class="item-card">
          <div class="item-card-header">
            <span class="step-number">5</span>
            <span class="step-title">{{ $t('view.downloads.manual.barcodeStep5Title') }}</span>
          </div>
          <div class="item-card-body">
            <p class="step-desc">{{ $t('view.downloads.manual.barcodeStep5Desc') }}</p>
          </div>
        </div>

        <div class="item-card">
          <div class="item-card-header">
            <span class="step-number">6</span>
            <span class="step-title">{{ $t('view.downloads.manual.barcodeStep6Title') }}</span>
          </div>
          <div class="item-card-body">
            <p class="step-desc">{{ $t('view.downloads.manual.barcodeStep6Desc') }}</p>
          </div>
        </div>

        <div class="item-card">
          <div class="item-card-header">
            <span class="step-number">7</span>
            <span class="step-title">{{ $t('view.downloads.manual.barcodeStep7Title') }}</span>
          </div>
          <div class="item-card-body">
            <p class="step-desc">{{ $t('view.downloads.manual.barcodeStep7Desc') }}</p>
          </div>
        </div>
      </div>
    </template>
  </modal>
</template>

<script>
import modal from '@/components/modal/modal-view.vue'

export default {
  name: 'PrintBridgeManualView',

  components: { modal },

  props: {
    isShow: {
      type: Boolean,
      default: false
    },
    sha256: {
      type: String,
      default: ''
    }
  },

  emits: ['closeModal']
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';
@import '@/assets/scss/responsive-style/web';

.section-heading {
  color: var(--base-font-color);
  font-weight: 600;
  padding-bottom: var(--sp-sm);
  border-bottom: 1px solid var(--color-border);
  background: transparent !important;
  margin-bottom: var(--sp-lg);
}

.item-card {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  margin-bottom: var(--sp-lg);
  overflow: hidden;
}

.item-card-header {
  background: var(--color-highlight-bg);
  color: var(--base-font-color);
  padding: var(--sp-md) var(--sp-lg);
  display: flex;
  align-items: center;
  gap: var(--sp-md);
}

.step-number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--base-font-color);
  color: #ffffff;
  font-size: var(--fs-sm);
  font-weight: 700;
  flex-shrink: 0;
}

.step-title {
  font-weight: 600;
  font-size: 0.95rem;
}

.item-card-body {
  padding: var(--sp-md) var(--sp-lg);
}

.step-desc {
  margin-bottom: var(--sp-sm);
  font-size: var(--fs-base);
  color: var(--base-font-color);
  line-height: var(--lh-md);
  opacity: 0.85;

  &:last-child {
    margin-bottom: 0;
  }
}

.step-desc--hash {
  overflow-wrap: anywhere;
}

.trouble-list {
  margin: 0;
  padding-left: var(--sp-xl);

  li {
    margin-bottom: var(--sp-sm);
  }
}
</style>
