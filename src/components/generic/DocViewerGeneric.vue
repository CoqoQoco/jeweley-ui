<!--
  DocViewerGeneric — ตัวเปิดเอกสารแนบ: HTML ใน iframe sandbox · รูป (contentType image/*) ใน <img> ย่อเต็มกรอบ สลับขนาดจริงได้
    - sandbox="allow-scripts allow-popups" เท่านั้น ห้ามมี allow-same-origin (สคริปต์ในเอกสารแตะ token ของแอปไม่ได้)
    - ลิงก์เปิดอายุ 5 นาที ขอใหม่เมื่อสลับเวอร์ชัน / เต็มจอ / เทียบ / ลองใหม่ / โหลดใหม่
    - เอกสารชนิด mock: อนุมัติ + เทียบกับจอจริง (screenshot ชื่อตรงกันก่อน ไม่งั้นใบล่าสุด · ไม่มี = ไม่แสดงปุ่ม)

  ตัวอย่างการใช้งาน:
  <DocViewerGeneric :versions="selectedVersions" :screenshots="screenshots" :loadLink="loadLink" @approve="onApprove" />

  Props:
    versions    — ทุกเวอร์ชันของเอกสารชิ้นเดียวกัน { id, kind, title, version, contentType, approvedAt, createDate }
    screenshots — เอกสารชนิด screenshot ทั้งหมด
    loadLink    — Function(docId) → Promise<url|null> (required)

  Emits: approve(doc)
-->
<template>
  <section v-if="current" class="doc-viewer">
    <div class="doc-viewer__bar">
      <b class="doc-viewer__title">{{ current.title }}</b>
      <ToggleGroupGeneric
        v-if="sortedVersions.length > 1"
        v-model="currentId"
        size="sm"
        :options="versionOptions"
        :ariaLabel="$t('common.doc.version')"
      />
      <span v-if="isMock && current.approvedAt" class="doc-viewer__approved">
        <i class="bi bi-check" aria-hidden="true"></i> {{ $t('common.doc.approved') }}
      </span>
      <span class="doc-viewer__actions">
        <!-- ตรวจ 403/404/429 ภายใน iframe ไม่ได้ จึงมีปุ่มโหลดใหม่ตลอด -->
        <ButtonGeneric
          variant="outline"
          icon="bi-arrow-repeat"
          class="doc-viewer__reload"
          :label="$t('common.doc.reload')"
          @click="load('main')"
        />
        <ButtonGeneric
          v-if="isMock && !current.approvedAt"
          variant="green"
          icon="bi-check"
          class="doc-viewer__approve"
          :label="$t('common.doc.approve')"
          @click="$emit('approve', current)"
        />
        <ButtonGeneric
          v-if="isImage(current)"
          variant="outline"
          :icon="actualSize ? 'bi-zoom-out' : 'bi-zoom-in'"
          class="doc-viewer__size"
          :label="$t(actualSize ? 'common.doc.fitWidth' : 'common.doc.actualSize')"
          @click="actualSize = !actualSize"
        />
        <ButtonGeneric
          v-if="compareDoc"
          variant="outline"
          icon="bi-layout-split"
          class="doc-viewer__compare"
          :label="$t('common.doc.compare')"
          @click="open(true)"
        />
        <ButtonGeneric
          variant="outline"
          icon="bi-arrows-fullscreen"
          class="doc-viewer__full"
          :label="$t('common.doc.fullscreen')"
          @click="open(false)"
        />
      </span>
    </div>

    <div class="doc-viewer__stage">
      <div class="doc-viewer__pane">
        <div v-if="main.state === 'ready' && isImage(current)" class="doc-viewer__image-box" tabindex="0">
          <img
            :key="main.url"
            :src="main.url"
            :alt="current.title"
            :class="['doc-viewer__image', { 'is-actual': actualSize }]"
            referrerpolicy="no-referrer"
            @error="onImageError('main', $event)"
          />
        </div>
        <iframe
          v-else-if="main.state === 'ready'"
          :src="main.url"
          :title="current.title"
          class="doc-viewer__frame"
          sandbox="allow-scripts allow-popups"
          referrerpolicy="no-referrer"
        ></iframe>
        <div v-else-if="main.state === 'loading'" class="doc-viewer__state" role="status">
          {{ $t('common.doc.loading') }}
        </div>
        <div v-else class="doc-viewer__state" role="alert">
          <span>{{ $t(`common.doc.${main.state}`) }}</span>
          <ButtonGeneric variant="outline" icon="bi-arrow-repeat" :label="$t('common.btn.retry')" @click="load('main')" />
        </div>
      </div>
    </div>

    <!-- mount ค้างไว้: vue-neat-modal ไม่เปิดเมื่อ mount มาพร้อม showModal=true -->
    <modal
      :showModal="fullscreen"
      @closeModal="close"
      width="min(1500px, 96vw)"
      headerVariant="main"
      contentPadding="none"
      :isShowActionPart="true"
    >
      <template #title>
        <span class="title-text-lg d-block">
          {{ current.title }}<template v-if="compare"> · {{ $t('common.doc.compare') }}</template>
        </span>
      </template>
      <template #content>
        <div v-if="fullscreen" class="doc-viewer__stage is-full" :class="{ 'is-compare': compare }">
          <div v-for="pane in panes" :key="pane.name" class="doc-viewer__pane">
            <b v-if="compare" class="doc-viewer__pane-label">{{ pane.label }}</b>
            <span v-if="compare && pane.note" class="doc-viewer__pane-note">{{ pane.note }}</span>
            <div v-if="pane.state === 'ready' && pane.isImage" class="doc-viewer__image-box" tabindex="0">
              <img
                :key="pane.url"
                :src="pane.url"
                :alt="pane.title"
                :class="['doc-viewer__image', { 'is-actual': actualSize }]"
                referrerpolicy="no-referrer"
                @error="onImageError(pane.name, $event)"
              />
            </div>
            <iframe
              v-else-if="pane.state === 'ready'"
              :src="pane.url"
              :title="pane.title"
              class="doc-viewer__frame"
              sandbox="allow-scripts allow-popups"
              referrerpolicy="no-referrer"
            ></iframe>
            <div v-else-if="pane.state === 'loading'" class="doc-viewer__state" role="status">
              {{ $t('common.doc.loading') }}
            </div>
            <div v-else class="doc-viewer__state" role="alert">
              <span>{{ $t(`common.doc.${pane.state}`) }}</span>
              <ButtonGeneric variant="outline" icon="bi-arrow-repeat" :label="$t('common.btn.retry')" @click="load(pane.name)" />
            </div>
          </div>
        </div>
      </template>
      <template #action>
        <ButtonGeneric
          v-if="panes.some((pane) => pane.isImage)"
          variant="outline"
          :icon="actualSize ? 'bi-zoom-out' : 'bi-zoom-in'"
          class="doc-viewer__size-full mr-2"
          :label="$t(actualSize ? 'common.doc.fitWidth' : 'common.doc.actualSize')"
          @click="actualSize = !actualSize"
        />
        <ButtonGeneric
          variant="outline"
          icon="bi-arrow-repeat"
          class="doc-viewer__reload-full mr-2"
          :label="$t('common.doc.reload')"
          @click="reloadFull"
        />
        <ButtonGeneric variant="outline" :label="$t('common.btn.close')" @click="close" />
      </template>
    </modal>
  </section>
</template>

<script>
import { defineAsyncComponent } from 'vue'
import dayjs from 'dayjs'

import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import ToggleGroupGeneric from '@/components/generic/ToggleGroupGeneric.vue'

const modal = defineAsyncComponent(() => import('@/components/modal/modal-view.vue'))

// อายุลิงก์ 5 นาที ถือว่าเก่าก่อน 10 วินาที
const LINK_TTL_MS = 5 * 60 * 1000 - 10 * 1000

const emptyPane = () => ({ state: 'loading', url: '' })

export default {
  name: 'DocViewerGeneric',

  components: {
    ButtonGeneric,
    ToggleGroupGeneric,
    modal
  },

  props: {
    versions: { type: Array, default: () => [] },
    screenshots: { type: Array, default: () => [] },
    loadLink: { type: Function, required: true }
  },

  emits: ['approve'],

  data() {
    // ไม่ reactive โดยตั้งใจ — ต้องมีก่อน watcher immediate ยิง
    this.links = {
      main: { seq: 0, stale: false, timer: null },
      real: { seq: 0, stale: false, timer: null }
    }
    return {
      currentId: null,
      main: emptyPane(),
      real: emptyPane(),
      fullscreen: false,
      compare: false,
      actualSize: false
    }
  },

  computed: {
    sortedVersions() {
      return [...this.versions].sort((a, b) => a.version - b.version)
    },

    latestId() {
      return this.sortedVersions[this.sortedVersions.length - 1]?.id ?? null
    },

    versionOptions() {
      return this.sortedVersions.map((doc) => ({ value: doc.id, label: `v${doc.version}` }))
    },

    current() {
      return this.sortedVersions.find((doc) => doc.id === this.currentId) || null
    },

    isMock() {
      return this.current?.kind === 'mock'
    },

    compareDoc() {
      if (!this.isMock || !this.screenshots.length) return null
      const newest = [...this.screenshots].sort(
        (a, b) => new Date(b.createDate) - new Date(a.createDate) || b.id - a.id
      )
      return newest.find((doc) => doc.title === this.current.title) || newest[0]
    },

    panes() {
      const panes = [
        {
          name: 'main',
          ...this.main,
          title: this.current.title,
          isImage: this.isImage(this.current),
          label: `${this.$t('common.doc.kind.mock')} v${this.current.version}`
        }
      ]
      const real = this.compare ? this.compareDoc : null
      if (real) {
        const date = real.createDate ? dayjs(real.createDate).format('DD/MM/YYYY') : ''
        panes.push({
          name: 'real',
          ...this.real,
          title: real.title,
          isImage: this.isImage(real),
          label: [this.$t('common.doc.realScreen'), real.title, `v${real.version}`, date].filter(Boolean).join(' · '),
          note: real.title !== this.current.title ? this.$t('common.doc.differentName') : ''
        })
      }
      return panes
    }
  },

  watch: {
    // เลือกเอกสารอื่น หรือมีเวอร์ชันใหม่เข้ามา → ไปเวอร์ชันล่าสุด
    latestId: {
      immediate: true,
      handler(id) {
        this.currentId = id
      }
    },

    currentId: {
      immediate: true,
      handler(id) {
        if (id != null) this.load('main')
      }
    }
  },

  beforeUnmount() {
    Object.values(this.links).forEach((link) => {
      clearTimeout(link.timer)
      link.seq += 1
    })
  },

  methods: {
    isImage(doc) {
      if (!doc) return false
      return doc.contentType ? doc.contentType.startsWith('image/') : doc.kind === 'screenshot'
    },

    onImageError(name, event) {
      // error ของรูปจากลิงก์เก่าห้ามทับลิงก์ใหม่
      if (event.target.getAttribute('src') !== this[name].url) return
      clearTimeout(this.links[name].timer)
      this[name] = { state: this.links[name].stale ? 'expired' : 'error', url: '' }
    },

    async load(name) {
      const doc = name === 'main' ? this.current : this.compareDoc
      if (!doc) return
      const link = this.links[name]
      const seq = ++link.seq
      clearTimeout(link.timer)
      this[name] = emptyPane()

      const url = await this.loadLink(doc.id)
      if (seq !== link.seq) return
      if (!url) {
        this[name] = { state: link.stale ? 'expired' : 'error', url: '' }
        return
      }
      this[name] = { state: 'ready', url }
      link.stale = false
      // กรอบที่โหลดแล้วแสดงต่อได้ แค่จดว่าลิงก์เก่า
      link.timer = setTimeout(() => {
        link.stale = true
      }, LINK_TTL_MS)
    },

    open(compare) {
      this.compare = compare
      this.fullscreen = true
      this.load('main')
      if (compare) this.load('real')
    },

    reloadFull() {
      this.load('main')
      if (this.compare) this.load('real')
    },

    close() {
      this.fullscreen = false
      this.compare = false
    }
  }
}
</script>

<style lang="scss" scoped>
.doc-viewer {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.doc-viewer__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-sm);
  padding: var(--sp-sm) var(--sp-md);
  border-bottom: 1px solid var(--color-border);
}

.doc-viewer__title {
  overflow-wrap: anywhere;
}

.doc-viewer__approved {
  padding: var(--sp-xs) var(--sp-sm);
  border-radius: var(--radius-sm);
  background: var(--color-green-bg);
  color: var(--base-green);
  font-size: var(--fs-sm);
  font-weight: 600;
}

.doc-viewer__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-sm);
  margin-left: auto;
}

.doc-viewer__stage {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  gap: var(--sp-md);
  height: 60vh;
  padding: var(--sp-md);
  background: var(--status-closed-bg);

  &.is-full {
    height: 72vh;
  }

  &.is-compare {
    grid-template-columns: repeat(2, minmax(0, 1fr));

    @media (max-width: 1024px) {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: none;
      grid-auto-rows: 60vh;
      overflow-y: auto;
    }
  }
}

.doc-viewer__pane {
  display: flex;
  flex-direction: column;
  gap: var(--sp-xs);
  min-width: 0;
  min-height: 320px;
}

.doc-viewer__pane-label {
  color: var(--base-font-color);
}

.doc-viewer__pane-note {
  font-size: var(--fs-sm);
  color: var(--base-sub-color);
}

.doc-viewer__image-box {
  flex: 1;
  min-height: 0;
  overflow: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-card-bg);
}

.doc-viewer__image {
  display: block;
  max-width: 100%;
  height: auto;

  &.is-actual {
    max-width: none;
  }
}

.doc-viewer__frame {
  flex: 1;
  width: 100%;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-card-bg);
}

.doc-viewer__state {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sp-sm);
  color: var(--base-sub-color);
  text-align: center;
}
</style>
