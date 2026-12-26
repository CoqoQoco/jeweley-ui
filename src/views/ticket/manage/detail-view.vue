<template>
  <div class="app-container">
    <PageHeaderGeneric
      :title="$t('view.ticket.detailTitle')"
      backRoute="ticket-manage"
    />

    <div v-if="ticket.id" :key="ticket.id" class="mt-2">
      <!-- 2-column work grid -->
      <div class="work-grid">
        <!-- LEFT: detail + response panels -->
        <div>
          <SectionCardGeneric
            :title="$t('view.ticket.detailTitle')"
            icon="bi-card-list"
            accent="main"
            headerStyle="legend"
            class="detail-panel mb-3"
          >
            <div class="detail-grid">
              <div class="detail-row">
                <span class="detail-label">{{ $t('view.ticket.field.ticketNo') }}:</span>
                <span class="detail-value">{{ ticket.ticketNo }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">{{ $t('view.ticket.field.type') }}:</span>
                <ticketTypeBadge :type="ticket.type" />
              </div>
              <div class="detail-row">
                <span class="detail-label">{{ $t('view.ticket.field.topic') }}:</span>
                <span class="detail-value">{{ ticket.topicName }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">{{ $t('view.ticket.field.createBy') }}:</span>
                <span class="detail-value">{{ ticket.createBy }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">{{ $t('view.ticket.field.createDate') }}:</span>
                <span class="detail-value">{{ formatDate(ticket.createDate) }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">{{ $t('view.ticket.field.updateDate') }}:</span>
                <span class="detail-value">{{ formatDate(ticket.updateDate) }}</span>
              </div>
            </div>

            <div class="detail-grid mt-3">
              <div class="detail-row">
                <span class="detail-label">{{ $t('view.ticket.deploy.title') }}:</span>
                <span><ticketDeployBadge :deployStatus="ticket.deployStatus" /></span>
              </div>
              <div v-if="ticket.deployDate" class="detail-row">
                <span class="detail-label">{{ $t('view.ticket.deploy.deployDate') }}:</span>
                <span class="detail-value">{{ formatDate(ticket.deployDate) }}</span>
              </div>
              <div v-if="ticket.commitUi" class="detail-row">
                <span class="detail-label">{{ $t('view.ticket.deploy.commitUi') }}:</span>
                <span class="detail-value">{{ ticket.commitUi }}</span>
              </div>
              <div v-if="ticket.commitApi" class="detail-row">
                <span class="detail-label">{{ $t('view.ticket.deploy.commitApi') }}:</span>
                <span class="detail-value">{{ ticket.commitApi }}</span>
              </div>
            </div>

            <div class="mt-3">
              <span class="detail-label">{{ $t('view.ticket.field.title') }}:</span>
              <div class="detail-value mt-1">{{ ticket.title }}</div>
            </div>

            <div class="mt-3">
              <span class="detail-label">{{ $t('view.ticket.field.description') }}:</span>
              <div class="description-box">{{ ticket.description }}</div>
            </div>

            <div class="mt-3" v-if="ticketImageUrls.length">
              <span class="detail-label">{{ $t('view.ticket.field.screenshot') }}:</span>
              <div class="image-gallery mt-2">
                <ImagePreview
                  v-for="(url, idx) in ticketImageUrls"
                  :key="idx"
                  :src="url"
                  :preview="true"
                  :width="220"
                  :alt="`${$t('view.ticket.field.screenshot')} ${idx + 1}`"
                />
              </div>
            </div>
            <div class="mt-3" v-else>
              <span class="detail-label">{{ $t('view.ticket.field.screenshot') }}:</span>
              <span class="no-image-hint ml-2">{{ $t('view.ticket.label.noImage') }}</span>
            </div>
          </SectionCardGeneric>

          <SectionCardGeneric
            :title="$t('view.ticket.thread.responseTitle')"
            icon="bi-chat-dots"
            accent="green"
            headerStyle="legend"
          >
            <TicketThread
              variant="chat"
              :entries="responseComments"
              :canPost="true"
              deleteMode="all"
              meRole="dev"
              :placeholder="$t('view.ticket.thread.placeholder')"
              :emptyText="$t('view.ticket.thread.empty')"
              @post="onPostResponse"
              @delete="onDeleteComment"
            />
          </SectionCardGeneric>

          <SectionCardGeneric
            v-if="backlinks.length"
            :title="`${$t('view.ticket.backlinks.title')} (${backlinks.length})`"
            icon="bi-link-45deg"
            accent="main"
            headerStyle="legend"
            class="backlinks-panel"
          >
            <div v-for="link in backlinks" :key="link.id" class="backlink-row">
              <router-link class="backlink-no" :to="ticketRoute(link)">{{ link.ticketNo }}</router-link>
              <span class="backlink-title">{{ link.title }}</span>
              <ticketStatusBadge :statusId="link.statusId" />
            </div>
          </SectionCardGeneric>
        </div>

        <!-- RIGHT: Status + tabs -->
        <div>
          <SectionCardGeneric
            :title="$t('view.ticket.field.status')"
            icon="bi-flag"
            accent="main"
            headerStyle="legend"
            class="mb-3"
          >
            <div class="form-row two-col">
              <FormFieldGeneric :label="$t('view.ticket.field.status')" :required="true">
                <DropdownGeneric
                  :modelValue="editStatus"
                  :options="statusOptions"
                  optionLabel="label"
                  optionValue="value"
                  :placeholder="$t('view.ticket.placeholder.status')"
                  @update:modelValue="editStatus = $event"
                />
              </FormFieldGeneric>
              <div class="d-flex align-items-end">
                <ButtonGeneric
                  variant="main"
                  icon="bi-arrow-repeat"
                  :label="$t('view.ticket.btn.updateStatus')"
                  @click="onUpdateStatus"
                />
              </div>
            </div>
          </SectionCardGeneric>

          <TabViewGeneric v-model="activeTab" :tabs="tabs" class="ticket-tabs">
            <template #report>
              <MarkdownViewGeneric
                v-if="ticket.devAnalysis"
                :text="ticket.devAnalysis"
                :docs="docs"
                :docHint="$t('view.ticket.doc.openHint')"
                :loadSummaries="loadSummaries"
                :summaryRoute="ticketRoute"
                @open-doc="onOpenDoc"
              >
                <template #summary="{ summary }">
                  <div class="summary-title">{{ summary.title }}</div>
                  <ticketStatusBadge :statusId="summary.statusId" />
                  <ticketDeployBadge class="ml-1" :deployStatus="summary.deployStatus || 'none'" />
                </template>
              </MarkdownViewGeneric>
              <div v-else class="tab-hint">{{ $t('view.ticket.thread.empty') }}</div>
            </template>

            <template #docs>
              <div v-if="docs === null" class="docs-unavailable">
                <template v-if="docsFailed">
                  <span class="tab-hint">{{ $t('view.ticket.doc.unavailable') }}</span>
                  <ButtonGeneric variant="outline" icon="bi-arrow-repeat" :label="$t('common.btn.retry')" @click="loadDocs" />
                </template>
              </div>
              <template v-else>
                <div v-if="docCards.length" ref="docGrid" class="doc-grid">
                  <DocCardGeneric
                    v-for="doc in docCards"
                    :key="groupKey(doc)"
                    :doc="doc"
                    :selected="groupKey(doc) === selectedDocKey"
                    @select="selectedDocKey = groupKey(doc)"
                  />
                </div>
                <div v-else class="tab-hint">{{ $t('view.ticket.doc.empty') }}</div>

                <DocViewerGeneric
                  v-if="selectedVersions.length"
                  class="doc-viewer-block"
                  :versions="selectedVersions"
                  :screenshots="screenshots"
                  :loadLink="loadDocLink"
                  @approve="onApproveDoc"
                />

                <div class="upload-row">
                  <FormFieldGeneric :label="$t('view.ticket.doc.kind')">
                    <DropdownGeneric v-model="upload.kind" :options="kindOptions" optionValue="value" />
                  </FormFieldGeneric>
                  <FormFieldGeneric ref="nameField" :label="$t('view.ticket.doc.name')" :required="true" :error="uploadError">
                    <InputTextGeneric
                      v-model="upload.title"
                      maxlength="200"
                      :placeholder="$t('view.ticket.doc.namePlaceholder')"
                    />
                  </FormFieldGeneric>
                  <ButtonGeneric
                    variant="outline"
                    icon="bi-paperclip"
                    class="upload-btn"
                    :label="$t('view.ticket.doc.attach')"
                    @click="onPickFile"
                  />
                  <input ref="fileInput" type="file" class="d-none" :accept="fileAccept" @change="onFileSelected" />
                </div>
                <div class="tab-hint mt-2">{{ $t('view.ticket.doc.rule') }}</div>
              </template>
            </template>

            <template #history>
              <TicketThread
                ref="historyThread"
                variant="timeline"
                :entries="historyEntries"
                :canPost="true"
                deleteMode="all"
                meRole="dev"
                :manualClear="true"
                :placeholder="$t('view.ticket.thread.placeholder')"
                :emptyText="$t('view.ticket.thread.empty')"
                @post="onPostNote"
                @delete="onDeleteComment"
              >
                <template #entry-extra="{ entry }">
                  <template v-if="entry.oldReport">
                    <ButtonGeneric
                      variant="plain"
                      class="old-report-toggle"
                      :icon="openedReports.includes(entry.key) ? 'bi-chevron-down' : 'bi-chevron-right'"
                      :label="$t('view.ticket.history.oldReport')"
                      :aria-expanded="openedReports.includes(entry.key)"
                      @click="toggleReport(entry.key)"
                    />
                    <div v-if="openedReports.includes(entry.key)" class="description-box">
                      <MarkdownViewGeneric
                        :text="entry.oldReport"
                        :docs="docs"
                        :docHint="$t('view.ticket.doc.openHint')"
                        :loadSummaries="loadSummaries"
                        :summaryRoute="ticketRoute"
                        @open-doc="onOpenDoc"
                      >
                        <template #summary="{ summary }">
                          <div class="summary-title">{{ summary.title }}</div>
                          <ticketStatusBadge :statusId="summary.statusId" />
                          <ticketDeployBadge class="ml-1" :deployStatus="summary.deployStatus || 'none'" />
                        </template>
                      </MarkdownViewGeneric>
                    </div>
                  </template>
                </template>
                <template #composer-header>
                  <ToggleGroupGeneric
                    v-model="noteType"
                    class="note-type"
                    size="sm"
                    :options="noteTypeOptions"
                    :ariaLabel="$t('view.ticket.history.noteType')"
                  />
                  <span class="tab-hint">{{ $t(`view.ticket.history.audience.${noteType}`) }}</span>
                </template>
              </TicketThread>
            </template>
          </TabViewGeneric>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { useTicketStore } from '@/stores/modules/api/ticket-store.js'
import { confirmThenSubmit } from '@/composables/useConfirmSubmit.js'
import { success, warning } from '@/services/alert/sweetAlerts.js'
import dayjs from 'dayjs'
import { getStatusOptions } from '../constants/ticket-status.js'

import PageHeaderGeneric from '@/components/generic/PageHeaderGeneric.vue'
import SectionCardGeneric from '@/components/generic/SectionCardGeneric.vue'
import FormFieldGeneric from '@/components/generic/FormFieldGeneric.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import DropdownGeneric from '@/components/prime-vue/DropdownGeneric.vue'
import ImagePreview from '@/components/prime-vue/ImagePreview.vue'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import TabViewGeneric from '@/components/generic/TabViewGeneric.vue'
import ToggleGroupGeneric from '@/components/generic/ToggleGroupGeneric.vue'
import MarkdownViewGeneric from '@/components/generic/MarkdownViewGeneric.vue'
import DocCardGeneric from '@/components/generic/DocCardGeneric.vue'
import DocViewerGeneric from '@/components/generic/DocViewerGeneric.vue'
import { escapeHtml } from '@/services/utils/markdown.js'
import TicketThread from '../components/ticket-thread.vue'
import ticketStatusBadge from '../components/ticket-status-badge.vue'
import ticketTypeBadge from '../components/ticket-type-badge.vue'
import ticketDeployBadge from '../components/ticket-deploy-badge.vue'

const DOC_KINDS = ['mock', 'read', 'screenshot']
const DOC_EXTENSIONS = ['html', 'htm', 'png', 'jpg', 'jpeg', 'webp']
const DOC_MAX_BYTES = 10 * 1024 * 1024

// รูปจอจริงแยกกลุ่มจาก mock/สรุป แม้ชื่อเดียวกัน (ใช้ชื่อตรงกันเป็นคู่เทียบ ไม่ใช่เวอร์ชันของ mock)
const groupKey = (doc) => `${doc.kind === 'screenshot' ? 'screenshot' : 'doc'}:${doc.title}`

const emptyState = () => ({
  ticket: {},
  editStatus: null,
  activeTab: 'report',
  docs: null,
  docsFailed: false,
  selectedDocKey: '',
  backlinks: [],
  noteType: 'analysis',
  openedReports: [],
  upload: { kind: 'mock', title: '' },
  uploadError: ''
})

export default {
  name: 'TicketManageDetailView',

  components: {
    PageHeaderGeneric,
    SectionCardGeneric,
    FormFieldGeneric,
    ButtonGeneric,
    DropdownGeneric,
    ImagePreview,
    InputTextGeneric,
    TabViewGeneric,
    ToggleGroupGeneric,
    MarkdownViewGeneric,
    DocCardGeneric,
    DocViewerGeneric,
    TicketThread,
    ticketStatusBadge,
    ticketTypeBadge,
    ticketDeployBadge
  },

  setup() {
    const ticketStore = useTicketStore()
    return { ticketStore }
  },

  data() {
    return emptyState()
  },

  computed: {
    ticketImageUrls() {
      if (this.ticket.imageUrls?.length) return this.ticket.imageUrls
      if (this.ticket.screenshotUrl) return [this.ticket.screenshotUrl]
      return []
    },

    statusOptions() {
      return getStatusOptions(this.$t)
    },

    responseComments() {
      return (this.ticket.comments || []).filter((c) => c.type === 'response')
    },

    historyEntries() {
      const comments = (this.ticket.comments || [])
        .filter((c) => c.type === 'analysis' || c.type === 'change')
        .map((c) => ({ ...c, key: `comment-${c.id}`, badge: this.commentBadge(c) }))

      const reports = (this.ticket.logs || [])
        .filter((log) => log.action === 'dev' && log.oldValue)
        .map((log) => ({
          key: `log-${log.id}`,
          createBy: log.createBy,
          createDate: log.createDate,
          authorRole: 'dev',
          deletable: false,
          badge: { label: this.$t('view.ticket.history.badge.report'), tone: 'main' },
          oldReport: log.oldValue
        }))

      return [...comments, ...reports].sort((a, b) => new Date(b.createDate) - new Date(a.createDate))
    },

    // 1 กลุ่ม = 1 การ์ด (แสดงเวอร์ชันล่าสุด) เรียงตามที่ API ส่งมา (ใหม่สุดก่อน)
    docCards() {
      const latest = new Map()
      for (const doc of this.docs || []) {
        const current = latest.get(groupKey(doc))
        if (!current || doc.version > current.version) latest.set(groupKey(doc), doc)
      }
      return [...latest.values()]
    },

    selectedVersions() {
      return (this.docs || []).filter((doc) => groupKey(doc) === this.selectedDocKey)
    },

    screenshots() {
      return (this.docs || []).filter((doc) => doc.kind === 'screenshot')
    },

    tabs() {
      const docCount = this.docs ? ` (${this.docCards.length})` : ''
      return [
        { value: 'report', label: this.$t('view.ticket.detailTab.report') },
        { value: 'docs', label: `${this.$t('view.ticket.detailTab.docs')}${docCount}` },
        { value: 'history', label: `${this.$t('view.ticket.detailTab.history')} (${this.historyEntries.length})` }
      ]
    },

    kindOptions() {
      return DOC_KINDS.map((value) => ({ value, label: this.$t(`common.doc.kind.${value}`) }))
    },

    noteTypeOptions() {
      return ['analysis', 'change'].map((value) => ({
        value,
        label: this.$t(`view.ticket.history.badge.${value}`)
      }))
    },

    fileAccept() {
      return DOC_EXTENSIONS.map((ext) => `.${ext}`).join(',')
    }
  },

  watch: {
    '$route.params.id'(id) {
      if (!id) return
      Object.assign(this, emptyState())
      this.loadPage()
    },

    'upload.title'() {
      this.uploadError = ''
    }
  },

  mounted() {
    this.loadPage()
  },

  methods: {
    loadPage() {
      this.loadTicket()
      this.loadDocs()
      this.loadBacklinks()
    },

    isCurrent(id) {
      return String(this.$route.params.id) === String(id)
    },

    async loadDocs() {
      const id = this.$route.params.id
      if (!id) return
      this.docsFailed = false
      const docs = await this.ticketStore.fetchDocs(Number(id))
      if (!this.isCurrent(id)) return
      this.docs = docs
      this.docsFailed = docs === null
      if (!this.selectedVersions.length) {
        this.selectedDocKey = this.docCards[0] ? groupKey(this.docCards[0]) : ''
      }
    },

    async loadBacklinks() {
      const id = this.$route.params.id
      if (!id) return
      const links = await this.ticketStore.fetchBacklinks(Number(id))
      if (this.isCurrent(id)) this.backlinks = links || []
    },

    groupKey,

    ticketRoute(ticket) {
      return { name: 'ticket-manage-detail', params: { id: ticket.id } }
    },

    loadSummaries(ticketNos) {
      return this.ticketStore.fetchTicketSummaries(ticketNos)
    },

    loadDocLink(docId) {
      return this.ticketStore.fetchDocViewLink(docId)
    },

    commentBadge(comment) {
      // system comment มีป้าย "ระบบ" ของ thread อยู่แล้ว
      if (comment.authorRole === 'system') return null
      return {
        label: this.$t(`view.ticket.history.badge.${comment.type}`),
        tone: comment.type === 'change' ? 'green' : 'main'
      }
    },

    toggleReport(key) {
      this.openedReports = this.openedReports.includes(key)
        ? this.openedReports.filter((k) => k !== key)
        : [...this.openedReports, key]
    },

    async onOpenDoc(doc) {
      this.selectedDocKey = groupKey(doc)
      this.activeTab = 'docs'
      await this.$nextTick()
      const card = this.$refs.docGrid?.querySelector('.is-selected')
      card?.scrollIntoView({ block: 'center' })
      card?.focus({ preventScroll: true })
    },

    onApproveDoc(doc) {
      const ticketId = this.ticket.id
      const docId = doc.id

      confirmThenSubmit(
        // sweetAlerts แสดงข้อความเป็น HTML — ชื่อเอกสารมาจากผู้ใช้ ต้อง escape
        `${escapeHtml(doc.title)} v${doc.version}`,
        this.$t('view.ticket.doc.confirmApprove'),
        async () => {
          const res = await this.ticketStore.approveDoc(docId)
          if (res !== undefined) {
            success(this.$t('view.ticket.doc.approveSuccess'))
            if (this.isCurrent(ticketId)) this.loadDocs()
          }
        }
      )
    },

    onPickFile() {
      if (!this.upload.title.trim()) {
        this.uploadError = this.$t('view.ticket.doc.nameRequired')
        this.$refs.nameField?.$el.querySelector('input')?.focus()
        return
      }
      // จับค่าตั้งแต่ก่อนเปิดตัวเลือกไฟล์ (ไม่ reactive โดยตั้งใจ)
      this.pendingUpload = { ticketId: this.ticket.id, kind: this.upload.kind, title: this.upload.title.trim() }
      this.$refs.fileInput.click()
    },

    async onFileSelected(event) {
      const file = event.target.files?.[0]
      // ล้างค่าเพื่อให้เลือกไฟล์เดิมซ้ำได้
      event.target.value = ''
      const pending = this.pendingUpload
      if (!file || !pending || !this.isCurrent(pending.ticketId)) return

      const extension = file.name.split('.').pop().toLowerCase()
      if (!DOC_EXTENSIONS.includes(extension) || file.size > DOC_MAX_BYTES) {
        warning(this.$t('view.ticket.doc.rule'))
        return
      }

      const { ticketId, kind, title } = pending
      const form = new FormData()
      form.append('TicketId', ticketId)
      form.append('Kind', kind)
      form.append('Title', title)
      form.append('File', file)

      const res = await this.ticketStore.uploadDoc(form)
      if (res !== undefined) {
        success(this.$t('view.ticket.doc.uploadSuccess'))
        if (!this.isCurrent(ticketId)) return
        this.upload.title = ''
        this.selectedDocKey = groupKey({ kind, title })
        this.loadDocs()
      }
    },

    onPostNote(msg) {
      return this.noteType === 'change' ? this.onPostChange(msg) : this.onPostAnalysis(msg)
    },

    async loadTicket() {
      const id = this.$route.params.id
      if (!id) return

      const res = await this.ticketStore.searchTickets({
        take: 1,
        skip: 0,
        sort: [],
        ticketId: Number(id)
      })
      if (!this.isCurrent(id)) return

      if (res?.data?.length) {
        const t = res.data[0]
        this.ticket = t
        this.editStatus = t.statusId
        this.ticketStore.markTicketAsRead(t.id)
      }
    },

    formatDate(date) {
      if (!date) return '-'
      return dayjs(date).format('DD/MM/YYYY HH:mm')
    },

    onUpdateStatus() {
      if (!this.editStatus) return

      const statusLabel = this.statusOptions.find((s) => s.value === this.editStatus)?.label || ''

      // จับค่าก่อนเปิด confirm — ผู้ใช้อาจสลับใบระหว่างนั้น
      const { id, ticketNo } = this.ticket
      const status = this.editStatus

      confirmThenSubmit(
        `${ticketNo} → ${statusLabel}`,
        this.$t('view.ticket.confirm.updateStatus'),
        async () => {
          const res = await this.ticketStore.updateStatus(id, status)
          if (res !== undefined) {
            success(this.$t('view.ticket.success.updateStatus'))
            if (this.isCurrent(id)) this.loadTicket()
          }
        }
      )
    },

    async onPostAnalysis(msg) {
      const { id } = this.ticket
      const res = await this.ticketStore.addTicketComment(id, 'analysis', msg)
      if (res !== undefined) {
        success(this.$t('view.ticket.thread.success.add'))
        if (!this.isCurrent(id)) return
        this.$refs.historyThread?.clearDraft()
        this.loadTicket()
      }
    },

    async onPostResponse(msg) {
      const { id } = this.ticket
      const res = await this.ticketStore.addTicketComment(id, 'response', msg)
      if (res !== undefined && this.isCurrent(id)) {
        this.ticket.comments = [...(this.ticket.comments || []), {
          id: Date.now(), type: 'response', authorRole: 'dev', message: msg, createBy: '', createDate: new Date().toISOString()
        }]
        this.loadTicket()
      }
    },

    async onPostChange(msg) {
      const { id } = this.ticket
      const res = await this.ticketStore.addTicketComment(id, 'change', msg)
      if (res !== undefined) {
        success(this.$t('view.ticket.thread.success.add'))
        if (!this.isCurrent(id)) return
        this.$refs.historyThread?.clearDraft()
        this.noteType = 'analysis'
        this.loadTicket()
      }
    },

    onDeleteComment(entry) {
      confirmThenSubmit(
        this.$t('view.ticket.thread.confirmDelete'),
        this.$t('common.btn.delete'),
        async () => {
          await this.ticketStore.deleteTicketComment(entry.id)
          success(this.$t('view.ticket.thread.success.delete'))
          this.loadTicket()
        }
      )
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/responsive-style/web';

.work-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--sp-lg);
  align-items: start;

  @media (max-width: 1024px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

:deep(.detail-panel.section-card) {
  background: var(--color-highlight-bg);
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--sp-sm) var(--sp-lg);

  @media (max-width: 1024px) {
    grid-template-columns: 1fr;
  }
}

.detail-row {
  display: flex;
  flex-direction: column;
  gap: var(--sp-xs);
}

.detail-label {
  font-weight: 600;
  color: var(--base-font-color);
  font-size: var(--fs-sm);
}

.detail-value {
  color: var(--base-sub-color);
  font-size: var(--fs-base);
}

.ticket-tabs {
  margin-top: var(--sp-2xl);

  // theme ของ PrimeVue ตั้งฟอนต์ของตัวเองให้ .p-tabview — ให้เนื้อหาในแท็บใช้ฟอนต์เดียวกับหน้า
  :deep(.p-tabview) {
    font-family: inherit;
  }
}

.backlinks-panel {
  margin-bottom: var(--sp-lg);
}

:deep(.backlinks-panel.section-card) {
  margin-top: var(--sp-2xl);
}

.backlink-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-sm);
  padding: var(--sp-sm) 0;

  & + & {
    border-top: 1px solid var(--color-border);
  }
}

.backlink-no {
  font-weight: 600;
  color: var(--base-font-color);
  text-decoration: underline;
}

.backlink-title {
  flex: 1 1 180px;
  min-width: 0;
  overflow-wrap: anywhere;
}

.summary-title {
  font-weight: 600;
  margin-bottom: var(--sp-xs);
}

.tab-hint {
  font-size: var(--fs-sm);
  color: var(--base-sub-color);
}

.docs-unavailable {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-md);
}

.doc-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: var(--sp-md);
}

.doc-viewer-block {
  margin-top: var(--sp-lg);
}

.upload-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) auto;
  gap: var(--sp-md);
  align-items: start;
  margin-top: var(--sp-lg);
  padding-top: var(--sp-lg);
  border-top: 1px solid var(--color-border);

  @media (max-width: 1024px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.upload-btn {
  align-self: end;
}

.old-report-toggle {
  padding-left: 0;
}

.note-type {
  align-self: flex-start;
}

.description-box {
  background: var(--color-card-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--sp-md);
  white-space: pre-wrap;
  line-height: var(--lh-md);
  font-size: var(--fs-base);
  margin-top: var(--sp-xs);
}

.image-gallery {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-md);
}

.no-image-hint {
  font-size: var(--fs-base);
  color: var(--base-sub-color);
  opacity: 0.7;
}

.form-row {
  &.two-col {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: var(--sp-lg);
    align-items: end;

    @media (max-width: 1024px) {
      grid-template-columns: 1fr;
    }
  }
}
</style>
