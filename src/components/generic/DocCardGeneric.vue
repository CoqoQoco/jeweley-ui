<!--
  DocCardGeneric — การ์ดเอกสารแนบ: ป้ายชนิด + ชื่อ + เวอร์ชัน · วันที่ · อนุมัติแล้ว
  ทั้งการ์ดเป็นปุ่ม (คลิก / Enter / Space)

  ตัวอย่างการใช้งาน:
  <DocCardGeneric :doc="doc" :selected="doc.title === selectedTitle" @select="onSelect" />

  Props:
    doc      — { id, kind: 'mock'|'read'|'screenshot', title, version, approvedAt, createDate }
    selected — Boolean|null ไฮไลต์ + aria-pressed (null = การ์ดแบบลิงก์ ไม่ใช่ตัวเลือก)
    hint     — ข้อความต่อท้ายบรรทัดรายละเอียด

  Emits: select(doc)
-->
<template>
  <button
    type="button"
    class="doc-card"
    :class="{ 'is-selected': selected }"
    :aria-pressed="selected"
    @click="$emit('select', doc)"
  >
    <span :class="['doc-card__kind', `is-${kind}`]">{{ $t(`common.doc.kind.${kind}`) }}</span>
    <b class="doc-card__title">{{ doc.title }}</b>
    <span class="doc-card__meta">{{ meta }}</span>
  </button>
</template>

<script>
import dayjs from 'dayjs'

const KINDS = ['mock', 'read', 'screenshot']

export default {
  name: 'DocCardGeneric',

  props: {
    doc: { type: Object, required: true },
    selected: { type: Boolean, default: null },
    hint: { type: String, default: '' }
  },

  emits: ['select'],

  computed: {
    kind() {
      return KINDS.includes(this.doc.kind) ? this.doc.kind : 'read'
    },

    meta() {
      return [
        `v${this.doc.version}`,
        this.doc.createDate ? dayjs(this.doc.createDate).format('DD/MM/YYYY') : '',
        this.doc.approvedAt ? this.$t('common.doc.approved') : '',
        this.hint
      ]
        .filter(Boolean)
        .join(' · ')
    }
  }
}
</script>

<style lang="scss" scoped>
.doc-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--sp-xs);
  min-width: 0;
  padding: var(--sp-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-card-bg);
  color: var(--base-sub-color);
  font-size: var(--fs-base);
  text-align: left;
  cursor: pointer;

  &:hover {
    border-color: var(--base-font-color);
  }

  &:focus-visible {
    outline: 2px solid var(--base-font-color);
    outline-offset: 2px;
  }

  &.is-selected {
    border-color: var(--base-font-color);
    background: var(--color-highlight-bg);
  }
}

.doc-card__kind {
  padding: var(--sp-xs) var(--sp-sm);
  border-radius: var(--radius-sm);
  font-size: var(--fs-sm);
  font-weight: 600;

  &.is-mock {
    background: var(--color-highlight-bg);
    color: var(--base-font-color);
  }

  &.is-read {
    background: var(--status-closed-bg);
    color: var(--status-closed);
  }

  &.is-screenshot {
    background: var(--color-green-bg);
    color: var(--base-green);
  }
}

.doc-card__title {
  overflow-wrap: anywhere;
}

.doc-card__meta {
  font-size: var(--fs-sm);
}
</style>
