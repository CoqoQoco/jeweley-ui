<!--
  StepManualGeneric — modal คู่มือแบบการ์ดขั้นตอน (เลขขั้น + หัวข้อ + คำอธิบาย + รูป + คำเตือน)
  หลายส่วน = แยกแท็บ (TabViewGeneric) · มีส่วนเดียว = ไม่แสดงแท็บ · เลขขั้นนับต่อเนื่องข้ามส่วน

  <StepManualGeneric
    :isShow="isShowManual"
    :title="$t('...')"
    :sections="[{ key: 'order', label: '...', steps: [{ title, desc, image, images, warning }] }]"
    initialSection="order"
    @closeModal="isShowManual = false"
  />

  Props:
    isShow         — เปิด/ปิด modal
    title          — หัวข้อ modal
    sections       — [{ key, label, steps: [{ title, desc, image?, images?, warning? }] }] (alt ของรูป = title ของขั้น)
                     desc: String (ขึ้นบรรทัดใหม่ด้วย \n) หรือ Array ทีละบรรทัด · images: หลายรูปเรียงลง (แทน image)
                     ลำดับในการ์ด: คำอธิบาย → คำเตือน → รูป
    nextLabel      — ({ key, label, number }) => ข้อความปุ่มท้ายแท็บที่พาไปส่วนถัดไป (ไม่ส่ง = ชื่อส่วนถัดไป)
    initialSection — key ของส่วนที่เปิดก่อน (ไม่ส่ง = ส่วนแรก) · เปิดใหม่ทุกครั้งกลับมาที่ส่วนนี้

  Emits: closeModal
-->
<template>
  <ModalView
    :showModal="isShow"
    width="900px"
    :fitHeight="true"
    :clickToClose="true"
    @closeModal="$emit('closeModal')"
  >
    <template #title>
      <span class="title-text-lg d-block">{{ title }}</span>
    </template>

    <template #content>
      <div ref="body" class="step-manual">
        <component
          :is="sections.length > 1 ? 'TabViewGeneric' : 'div'"
          :key="openCount"
          class="step-manual__view"
          v-bind="sections.length > 1 ? { modelValue: activeKey, tabs } : {}"
          @update:modelValue="activeKey = $event"
        >
          <template v-for="section in numberedSections" :key="section.key" #[slotName(section)]>
            <div v-for="step in section.steps" :key="step.number" class="manual-step">
              <div class="manual-step__header">
                <span class="manual-step__number">{{ step.number }}</span>
                <span class="manual-step__title">{{ step.title }}</span>
              </div>
              <div class="manual-step__body">
                <p class="manual-step__desc">{{ step.desc }}</p>
                <div v-if="step.warning" class="manual-step__warning">
                  <i class="bi bi-exclamation-triangle mr-2"></i>
                  <span>{{ step.warning }}</span>
                </div>
                <img
                  v-for="image in step.images"
                  :key="image"
                  :src="image"
                  :alt="step.title"
                  class="manual-step__image"
                />
              </div>
            </div>
            <div v-if="section.next" class="manual-step__next">
              <ButtonGeneric
                variant="outline"
                icon="bi-arrow-right"
                :label="nextText(section.next)"
                @click="activeKey = section.next.key"
              />
            </div>
          </template>
        </component>
      </div>
    </template>
  </ModalView>
</template>

<script>
import ModalView from '@/components/modal/modal-view.vue'
import TabViewGeneric from '@/components/generic/TabViewGeneric.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'

export default {
  name: 'StepManualGeneric',

  components: {
    ModalView,
    TabViewGeneric,
    ButtonGeneric
  },

  props: {
    isShow: {
      type: Boolean,
      default: false
    },
    title: {
      type: String,
      default: ''
    },
    sections: {
      type: Array,
      default: () => []
    },
    initialSection: {
      type: String,
      default: ''
    },
    nextLabel: {
      type: Function,
      default: null
    }
  },

  emits: ['closeModal'],

  data() {
    return {
      activeKey: this.initialSection || this.sections[0]?.key || '',
      openCount: 0
    }
  },

  computed: {
    tabs() {
      return this.sections.map((section) => ({ value: section.key, label: section.label }))
    },

    numberedSections() {
      let number = 0
      const sections = this.sections.map((section) => ({
        ...section,
        steps: section.steps.map((step) => ({
          ...step,
          desc: [].concat(step.desc).join('\n'),
          images: step.images || (step.image ? [step.image] : []),
          number: ++number
        }))
      }))
      return sections.map((section, index) => {
        const next = sections[index + 1]
        return {
          ...section,
          next: next && { key: next.key, label: next.label, number: next.steps[0]?.number }
        }
      })
    }
  },

  watch: {
    isShow(value) {
      if (!value) return
      this.activeKey = this.initialSection || this.sections[0]?.key || ''
      // TabViewGeneric จำแท็บที่เคยเปิดไว้ — สร้างใหม่ทุกครั้งที่เปิดคู่มือ
      this.openCount += 1
    },

    activeKey() {
      this.$nextTick(this.scrollToTop)
    }
  },

  methods: {
    nextText(next) {
      return this.nextLabel ? this.nextLabel(next) : next.label
    },

    slotName(section) {
      return this.sections.length > 1 ? section.key : 'default'
    },

    scrollToTop() {
      // มีแท็บ = กรอบเลื่อนคือ panels · ส่วนเดียว = ตัว wrapper ของขั้นตอน
      const body = this.$refs.body
      const scroller = body?.querySelector('.p-tabview-panels') || body?.firstElementChild
      if (scroller) scroller.scrollTop = 0
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';

// เนื้อหาเลื่อนในกรอบของตัวเอง หัวข้อ modal (ปุ่มปิด) และแถบแท็บจึงค้างอยู่
// 200px = ที่ modal-view (fitHeight) เว้นจากจอ 100px + หัวข้อ ~50px + padding เนื้อหา var(--sp-xl) x 2
.step-manual {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 200px);

  > .step-manual__view {
    flex: 1;
    min-height: 0;
  }

  > div.step-manual__view:not(.tab-view-generic) {
    overflow-y: auto;
  }

  > .tab-view-generic {
    display: flex;
    flex-direction: column;

    :deep(.tab-view-generic__panels) {
      flex: 1;
      min-height: 0;
    }

    :deep(.p-tabview-panels) {
      height: 100%;
      overflow-y: auto;
    }
  }
}

.manual-step {
  // การ์ดต้องไม่ถูกบีบเมื่ออยู่ในกรอบเลื่อน
  flex-shrink: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;

  & + & {
    margin-top: var(--sp-lg);
  }

  &__header {
    display: flex;
    align-items: center;
    gap: var(--sp-md);
    padding: var(--sp-md) var(--sp-lg);
    background: var(--color-highlight-bg);
    color: var(--base-font-color);
  }

  &__number {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: var(--sp-2xl);
    height: var(--sp-2xl);
    border-radius: 50%;
    background: var(--base-font-color);
    color: var(--on-inverse);
    font-size: var(--fs-sm);
    font-weight: 700;
  }

  &__title {
    font-size: var(--fs-lg);
    font-weight: 600;
  }

  &__body {
    padding: var(--sp-md) var(--sp-lg);
  }

  &__desc {
    margin-bottom: var(--sp-md);
    color: var(--base-sub-color);
    font-size: var(--fs-base);
    line-height: 1.6;
    white-space: pre-line;
  }

  &__image {
    display: block;
    max-width: 100%;
    height: auto;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-sm);

    & + .manual-step__image {
      margin-top: var(--sp-md);
    }
  }

  &__next {
    display: flex;
    justify-content: flex-end;
    margin-top: var(--sp-lg);
  }

  &__warning {
    display: flex;
    margin-bottom: var(--sp-md);
    padding: var(--sp-md);
    border: 1px solid var(--base-warning);
    border-radius: var(--radius-sm);
    background: color-mix(in srgb, var(--base-warning) 15%, var(--color-card-bg));
    color: var(--base-sub-color);
    font-size: var(--fs-base);
    line-height: 1.6;
  }
}
</style>
