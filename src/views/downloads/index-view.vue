<template>
  <div class="downloads-view">
    <pageTitle :title="$t('view.downloads.pageTitle')" :isShowBtnClose="false" />

    <div class="downloads-grid">
      <SectionCardGeneric v-for="item in downloadItems" :key="item.id" class="download-card">
        <div class="download-card-inner">
          <div class="download-card-icon">
            <i :class="['bi', item.icon]"></i>
          </div>
          <div class="download-card-info">
            <div class="download-card-title-row">
              <span class="download-name">{{ $t(item.nameKey) }}</span>
              <span class="download-version-badge">{{ item.version }}</span>
            </div>
            <p class="download-desc">{{ $t(item.descKey) }}</p>
            <p class="download-meta">{{ item.sizeLabel }} &middot; {{ item.os }}</p>
            <p v-if="item.sha256" class="download-meta download-meta--hash">SHA-256: {{ item.sha256 }}</p>
            <div class="download-actions">
              <ButtonGeneric
                variant="main"
                icon="bi-download"
                :label="$t('common.btn.download')"
                @click="download(item)"
              />
              <ButtonGeneric
                v-if="item.hasManual"
                variant="outline"
                icon="bi-journal-text"
                :label="$t('view.downloads.manualBtn')"
                class="ml-2"
                @click="openManual(item)"
              />
              <ButtonGeneric
                v-if="item.hasBridgeTest"
                variant="outline"
                icon="bi-plug"
                :label="$t('view.downloads.bridgeTest.btn')"
                class="ml-2"
                @click="openBridgeTest(item)"
              />
            </div>
            <bridgeTestPanel
              v-if="item.hasBridgeTest && activeTestId === item.id"
              ref="bridgeTest"
              :latestVersion="item.version"
            />
          </div>
        </div>
      </SectionCardGeneric>
    </div>

    <!-- ต้อง mount ค้างไว้แล้วสลับ isShow: vue-neat-modal ไม่แสดงถ้าถูกสร้างมาพร้อมค่า true (ห้ามใช้ v-if / async) -->
    <printBridgeManualView
      :isShow="isShowManual && activeManualId === 'print-bridge'"
      :sha256="printBridgeSha256"
      @closeModal="closeManual"
    />
  </div>
</template>

<script>
import { defineAsyncComponent } from 'vue'

import SectionCardGeneric from '@/components/generic/SectionCardGeneric.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import bridgeTestPanel from './components/bridge-test-panel.vue'
import printBridgeManualView from './modal/print-bridge-manual-view.vue'
import { DOWNLOAD_ITEMS } from '@/config/downloads-config.js'

const pageTitle = defineAsyncComponent(() => import('@/components/custom/page-title.vue'))

export default {
  name: 'DownloadsIndexView',

  components: {
    pageTitle,
    SectionCardGeneric,
    ButtonGeneric,
    bridgeTestPanel,
    printBridgeManualView
  },

  data() {
    return {
      downloadItems: DOWNLOAD_ITEMS,
      isShowManual: false,
      activeManualId: null,
      activeTestId: null
    }
  },

  computed: {
    printBridgeSha256() {
      return this.downloadItems.find((item) => item.id === 'print-bridge')?.sha256
    }
  },

  methods: {
    download(item) {
      window.location.href = item.url
    },

    openManual(item) {
      this.activeManualId = item.id
      this.isShowManual = true
    },

    openBridgeTest(item) {
      if (this.activeTestId === item.id) {
        this.$refs.bridgeTest?.[0]?.run()
        return
      }
      this.activeTestId = item.id
    },

    closeManual() {
      this.isShowManual = false
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/responsive-style/web';

.downloads-view {
  padding: var(--sp-lg);
}

.downloads-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(480px, 1fr));
  gap: var(--sp-lg);
  margin-top: var(--sp-lg);
}

.download-card-inner {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-lg);
}

.download-card-icon {
  flex-shrink: 0;
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-highlight-bg);
  border-radius: var(--radius-lg);
  font-size: 1.75rem;
  color: var(--base-font-color);
}

.download-card-info {
  flex: 1;
  min-width: 0;
}

.download-card-title-row {
  display: flex;
  align-items: center;
  gap: var(--sp-sm);
  margin-bottom: var(--sp-xs);
  flex-wrap: wrap;
}

.download-name {
  font-size: var(--fs-lg);
  font-weight: 700;
  color: var(--base-font-color);
}

.download-version-badge {
  display: inline-block;
  padding: 2px var(--sp-sm);
  background: var(--color-highlight-bg);
  color: var(--base-font-color);
  border-radius: var(--radius-sm);
  font-size: var(--fs-sm);
  font-weight: 600;
  border: 1px solid var(--color-border);
}

.download-desc {
  font-size: var(--fs-base);
  color: var(--base-font-color);
  line-height: var(--lh-md);
  margin-bottom: var(--sp-xs);
  opacity: 0.8;
}

.download-meta {
  font-size: var(--fs-sm);
  color: var(--base-font-color);
  opacity: 0.55;
  margin-bottom: var(--sp-md);
  overflow-wrap: anywhere;

  &:has(+ .download-meta) {
    margin-bottom: var(--sp-xs);
  }
}

.download-meta--hash {
  font-size: var(--fs-base);
  opacity: 1;
}

.download-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

@media (max-width: 600px) {
  .downloads-grid {
    grid-template-columns: 1fr;
  }

  .download-card-inner {
    flex-direction: column;
  }
}
</style>
