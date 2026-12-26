<!--
  MarkdownViewGeneric — ตัวแสดง markdown กลาง (marked → DOMPurify whitelist เข้ม)
  ข้อความล้วนแบบเก่ายังอ่านได้ (ขึ้นบรรทัดใหม่ตามที่พิมพ์ · HTML ดิบแสดงเป็นตัวอักษร) · ว่าง → ไม่แสดงอะไร

  ความสามารถ:
    - properties หัวข้อความ (--- key: value ---) → chip
    - callout (> [!warning|note|info])
    - เลข ticket (TK + 12 หลัก) → ลิงก์ + popover สรุป (ต้องส่ง loadSummaries — รวมเลขเป็น request เดียว cache อยู่กับ instance)
    - ![[ชื่อเอกสาร]] → การ์ด DocCardGeneric (ต้องส่ง docs · หาเอกสารไม่เจอ = ข้อความ "เอกสารแนบ: ชื่อ")

  ตัวอย่างการใช้งาน:
  <MarkdownViewGeneric
    :text="ticket.devAnalysis"
    :docs="docs"
    :loadSummaries="loadSummaries"
    :summaryRoute="(s) => ({ name: 'ticket-manage-detail', params: { id: s.id } })"
    @open-doc="onOpenDoc"
  >
    <template #summary="{ summary }">{{ summary.title }}</template>
  </MarkdownViewGeneric>

  Props:
    text          — ข้อความ markdown
    docs          — Array|null เอกสารที่ embed ได้ { id, kind, title, version, approvedAt, createDate }
    docHint       — ข้อความท้ายการ์ดเอกสารที่ embed
    loadSummaries — Function(ticketNos[≤30]) → Promise<Array|null> (null = โหลดไม่ได้ ไม่ cache · โหลดไม่ได้/ไม่พบ = เลขเป็นข้อความธรรมดา)
    summaryRoute  — Function(summary) → route location ของใบ
    maxHeight     — ความสูงสูงสุดก่อนเลื่อน ('none' = ไม่จำกัด)

  Slots: #summary="{ summary }" เนื้อหา popover
  Emits: open-doc(doc)
-->
<template>
  <div
    v-if="hasText"
    class="markdown-view"
    :class="{ 'is-scroll': maxHeight !== 'none' }"
    :style="maxHeight !== 'none' ? { maxHeight } : null"
    :tabindex="maxHeight !== 'none' ? 0 : undefined"
    @click="onClick"
    @mouseover="onOver"
    @mouseout="onOut"
    @focusin="onOver"
    @focusout="onOut"
  >
    <div v-if="parsed.properties.length" class="markdown-view__props">
      <span v-for="prop in parsed.properties" :key="prop.key" class="markdown-view__prop">
        {{ prop.key }}: {{ prop.value }}
      </span>
    </div>

    <template v-for="(block, index) in blocks" :key="index">
      <div v-if="block.type === 'callout'" :class="['markdown-view__callout', `is-${block.tone}`]" role="note">
        <i :class="['bi', block.icon]" aria-hidden="true"></i>
        <div class="markdown-view__body" v-html="block.html"></div>
      </div>
      <DocCardGeneric
        v-else-if="block.type === 'embed'"
        class="markdown-view__embed"
        :doc="block.doc"
        :hint="docHint"
        @select="$emit('open-doc', $event)"
      />
      <div v-else class="markdown-view__body" v-html="block.html"></div>
    </template>

    <OverlayPanel v-if="loadSummaries" ref="popover" appendTo="body">
      <div v-if="hoverSummary" class="markdown-view__summary">
        <slot name="summary" :summary="hoverSummary">
          <b>{{ hoverSummary.ticketNo }} · {{ hoverSummary.title }}</b>
        </slot>
      </div>
    </OverlayPanel>
  </div>
</template>

<script>
import OverlayPanel from 'primevue/overlaypanel'

import DocCardGeneric from '@/components/generic/DocCardGeneric.vue'
import { markdown, sanitizeHtml, parseFrontmatter } from '@/services/utils/markdown.js'

const TICKET_RE = /TK\d{12}/g
const CALLOUT_RE = /^\s*\[!(warning|note|info)\][ \t]*/i
const EMBED_RE = /^!\[\[([^\]]+)\]\]$/
const EMBED_ALL_RE = /!\[\[([^\]]+)\]\]/g
const CALLOUTS = {
  warning: { tone: 'warning', icon: 'bi-exclamation-triangle' },
  note: { tone: 'note', icon: 'bi-bookmark' },
  info: { tone: 'note', icon: 'bi-info-circle' }
}
const BATCH_SIZE = 30

export default {
  name: 'MarkdownViewGeneric',

  components: {
    DocCardGeneric,
    OverlayPanel
  },

  props: {
    text: { type: String, default: '' },
    docs: { type: Array, default: null },
    docHint: { type: String, default: '' },
    loadSummaries: { type: Function, default: null },
    summaryRoute: { type: Function, default: null },
    maxHeight: { type: String, default: 'none' }
  },

  emits: ['open-doc'],

  data() {
    // cache อยู่กับ instance เท่านั้น — ห้ามค้างข้ามผู้ใช้ / ข้ามการเปิดหน้า
    this.inflight = new Set()
    return { hoverNo: '', summaries: {} }
  },

  computed: {
    hasText() {
      return !!(this.text || '').trim()
    },

    parsed() {
      return parseFrontmatter(this.text)
    },

    ticketNos() {
      if (!this.loadSummaries) return []
      return [...new Set((this.text || '').match(TICKET_RE) || [])]
    },

    blocks() {
      const tokens = markdown.lexer(this.parsed.body)
      const out = []
      let chunk = []
      const flush = () => {
        if (!chunk.length) return
        chunk.links = tokens.links
        const html = this.toHtml(markdown.parser(chunk))
        if (html.trim()) out.push({ type: 'html', html })
        chunk = []
      }

      for (const token of tokens) {
        if (token.type === 'blockquote') {
          const match = token.text.match(CALLOUT_RE)
          if (match) {
            flush()
            out.push({
              type: 'callout',
              ...CALLOUTS[match[1].toLowerCase()],
              html: this.toHtml(markdown.parse(token.text.slice(match[0].length)))
            })
            continue
          }
        }
        if (token.type === 'paragraph' && this.docs) {
          const match = token.text.trim().match(EMBED_RE)
          const doc = match && this.pickDoc(match[1].trim())
          if (doc) {
            flush()
            out.push({ type: 'embed', doc })
            continue
          }
        }
        chunk.push(token)
      }
      flush()
      return out
    },

    hoverSummary() {
      return this.summaries[this.hoverNo] || null
    }
  },

  watch: {
    ticketNos: {
      immediate: true,
      handler(nos) {
        this.fetchSummaries(nos)
      }
    }
  },

  methods: {
    pickDoc(title) {
      const named = (this.docs || []).filter((doc) => doc.title === title)
      if (!named.length) return null
      // ชื่อเดียวกับรูปจอจริง → เอา mock/สรุปก่อน
      const documents = named.filter((doc) => doc.kind !== 'screenshot')
      const same = documents.length ? documents : named
      return same.reduce((a, b) => (b.version > a.version ? b : a))
    },

    // sanitize ก่อน แล้วค่อยแต่งลิงก์ — ลิงก์ที่เติมหลังจากนี้มีแต่ค่าที่ระบบสร้างเอง
    toHtml(rawHtml) {
      const template = document.createElement('template')
      template.innerHTML = sanitizeHtml(rawHtml)
      template.content.querySelectorAll('a[href]').forEach((anchor) => {
        anchor.setAttribute('target', '_blank')
        anchor.setAttribute('rel', 'noopener noreferrer')
      })
      this.nameEmbeds(template.content)
      if (this.loadSummaries) this.linkTickets(template.content)
      return template.innerHTML
    },

    // ![[ชื่อ]] ที่ไม่ได้เป็นการ์ด → "เอกสารแนบ: ชื่อ" (เขียนเป็น text node เท่านั้น ไม่ตีความเป็น HTML)
    nameEmbeds(node) {
      for (const child of Array.from(node.childNodes)) {
        if (child.nodeType === 1) {
          if (!['CODE', 'PRE'].includes(child.nodeName)) this.nameEmbeds(child)
        } else if (child.nodeType === 3) {
          child.nodeValue = child.nodeValue.replace(EMBED_ALL_RE, (match, name) =>
            this.$t('common.doc.embed', { name: name.trim() })
          )
        }
      }
    },

    // เดินเฉพาะ text node (ข้าม a / code / pre)
    linkTickets(node) {
      for (const child of Array.from(node.childNodes)) {
        if (child.nodeType === 1) {
          if (!['A', 'CODE', 'PRE'].includes(child.nodeName)) this.linkTickets(child)
          continue
        }
        if (child.nodeType !== 3) continue

        const value = child.nodeValue
        const fragment = document.createDocumentFragment()
        let last = 0
        for (const match of value.matchAll(TICKET_RE)) {
          // ยังโหลดอยู่ / โหลดไม่ได้ / ไม่พบใบ → คงเป็นข้อความ ไม่สร้างลิงก์ที่กดไปไหนไม่ได้
          const location = this.locationOf(match[0])
          if (!location) continue
          fragment.append(value.slice(last, match.index), this.ticketAnchor(match[0], location))
          last = match.index + match[0].length
        }
        if (!last) continue
        fragment.append(value.slice(last))
        child.replaceWith(fragment)
      }
    },

    locationOf(ticketNo) {
      const summary = this.summaries[ticketNo]
      return summary && this.summaryRoute && this.$router ? this.summaryRoute(summary) : null
    },

    ticketAnchor(ticketNo, location) {
      const anchor = document.createElement('a')
      anchor.className = 'ticket-link'
      anchor.setAttribute('data-ticket', ticketNo)
      anchor.setAttribute('href', this.$router.resolve(location).href)
      anchor.textContent = ticketNo
      return anchor
    },

    async fetchSummaries(nos) {
      const missing = nos.filter((no) => !(no in this.summaries) && !this.inflight.has(no))
      if (!missing.length) return
      missing.forEach((no) => this.inflight.add(no))
      for (let i = 0; i < missing.length; i += BATCH_SIZE) {
        const batch = missing.slice(i, i + BATCH_SIZE)
        const found = await this.loadSummaries(batch)
        batch.forEach((no) => {
          this.inflight.delete(no)
          if (found) this.summaries[no] = found.find((item) => item.ticketNo === no) || null
        })
      }
    },

    ticketAnchorOf(event) {
      return event.target?.closest?.('a[data-ticket]') || null
    },

    onClick(event) {
      const anchor = this.ticketAnchorOf(event)
      if (!anchor || event.button || event.ctrlKey || event.metaKey || event.shiftKey) return
      event.preventDefault()
      const location = this.locationOf(anchor.dataset.ticket)
      if (location) this.$router.push(location)
    },

    onOver(event) {
      const anchor = this.ticketAnchorOf(event)
      if (!anchor || anchor === this.hoverElement || !this.summaries[anchor.dataset.ticket]) return
      this.hoverElement = anchor
      this.hoverNo = anchor.dataset.ticket
      this.$refs.popover?.show(event, anchor)
    },

    onOut(event) {
      const anchor = this.ticketAnchorOf(event)
      if (!anchor || anchor.contains(event.relatedTarget)) return
      this.hoverElement = null
      this.$refs.popover?.hide()
    }
  }
}
</script>

<style lang="scss" scoped>
.markdown-view {
  display: flex;
  flex-direction: column;
  gap: var(--sp-sm);
  min-width: 0;
  white-space: normal;
  font-size: var(--fs-base);
  line-height: var(--lh-md);
  color: var(--base-sub-color);
  overflow-wrap: anywhere;

  &.is-scroll {
    overflow-y: auto;
  }
}

.markdown-view__props {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-xs);
}

.markdown-view__prop {
  padding: var(--sp-xs) var(--sp-sm);
  border-radius: var(--radius-sm);
  background: var(--status-closed-bg);
  color: var(--status-closed);
  font-size: var(--fs-sm);
  font-weight: 600;
}

.markdown-view__callout {
  display: flex;
  gap: var(--sp-sm);
  padding: var(--sp-sm) var(--sp-md);
  border: 1px solid var(--base-warning);
  border-radius: var(--radius-md);
  background: var(--status-open-bg);

  &.is-note {
    border-color: var(--base-green);
    background: var(--color-green-bg);
  }
}

.markdown-view__embed {
  width: 100%;
}

.markdown-view__body {
  min-width: 0;

  > :deep(:first-child) {
    margin-top: 0;
  }

  > :deep(:last-child) {
    margin-bottom: 0;
  }

  :deep(h1),
  :deep(h2),
  :deep(h3),
  :deep(h4),
  :deep(h5),
  :deep(h6) {
    margin: var(--sp-md) 0 var(--sp-xs);
    font-size: var(--fs-base);
    font-weight: 700;
    color: var(--base-font-color);
  }

  :deep(h1),
  :deep(h2) {
    font-size: var(--fs-lg);
  }

  :deep(p),
  :deep(ul),
  :deep(ol),
  :deep(pre),
  :deep(table),
  :deep(blockquote) {
    margin: 0 0 var(--sp-sm);
  }

  :deep(ul),
  :deep(ol) {
    padding-left: var(--sp-xl);
  }

  :deep(blockquote),
  :deep(pre) {
    padding: var(--sp-sm) var(--sp-md);
    border-radius: var(--radius-sm);
    background: var(--status-closed-bg);
  }

  :deep(pre) {
    overflow-x: auto;
  }

  :deep(code) {
    padding: 0 var(--sp-xs);
    border-radius: var(--radius-sm);
    background: var(--status-closed-bg);
    color: inherit;
  }

  :deep(table) {
    display: block;
    max-width: 100%;
    overflow-x: auto;
    border-collapse: collapse;
  }

  :deep(th),
  :deep(td) {
    padding: var(--sp-xs) var(--sp-sm);
    border: 1px solid var(--color-border);
    text-align: left;
    // ไม่หักกลางคำในตาราง — ให้ตารางเลื่อนแนวนอนแทน
    overflow-wrap: normal;
    word-break: normal;
  }

  :deep(th) {
    background: var(--color-highlight-bg);
    color: var(--base-font-color);
  }

  :deep(a) {
    color: var(--base-font-color);
    text-decoration: underline;
  }

  :deep(a.ticket-link) {
    font-weight: 600;
  }
}

.markdown-view__summary {
  max-width: 280px;
}
</style>
