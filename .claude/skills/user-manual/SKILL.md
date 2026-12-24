---
name: user-manual
description: สร้างปุ่มคู่มือ + manual modal พร้อม screenshot สำหรับหน้า feature — ใช้เมื่อต้องการ in-app user guide, help modal, คู่มือการใช้งาน
---

# User Manual Pattern

มาตรฐานสำหรับสร้างปุ่ม "คู่มือ" และ manual modal พร้อม screenshot ในระบบ

**ตัวกลาง**: `src/components/generic/StepManualGeneric.vue` — คู่มือใหม่ทุกตัวใช้ตัวนี้ ห้ามก๊อป template/style ของคู่มือเดิม

**Reference จริง**: `src/views/sale/manual/sale-flow-manual-view.vue`

(คู่มือเดิม เช่น `stock/move-location/modal/manual-view.vue` ยังเขียนเอง — ไม่ใช่ต้นแบบ)

---

## 1. ปุ่มเปิดคู่มือ

ใช้ `ButtonGeneric variant="outline" icon="bi-journal-text"` วางก่อนปุ่มหลักของหน้า

| ตำแหน่ง | slot |
|---|---|
| หน้าที่ใช้ `PageHeaderGeneric` | `#actions` |
| หน้าที่ใช้ `page-title` | `#rightSlot` (ใส่ `class="mr-2"`) |
| search bar `.btn-submit-container-between` | กลุ่มขวา ก่อนปุ่มค้นหา (ใส่ `class="mr-2"`) |

```vue
<ButtonGeneric
  variant="outline"
  icon="bi-journal-text"
  :label="$t('...button')"
  @click="isShowManual = true"
/>
```

---

## 2. ไฟล์คู่มือของ feature

ประกอบ `sections` แล้วส่งเข้า `StepManualGeneric` — ไม่ต้องเขียน template การ์ดหรือ SCSS เอง

```vue
<template>
  <StepManualGeneric
    :isShow="isShow"
    :title="$t('...title')"
    :sections="sections"
    :initialSection="initialSection"
    @closeModal="$emit('closeModal')"
  />
</template>

<script>
import StepManualGeneric from '@/components/generic/StepManualGeneric.vue'
import imgCreate from '@/assets/manuals/<feature>/01-create.png'

export default {
  components: { StepManualGeneric },
  props: {
    isShow: { type: Boolean, default: false },
    initialSection: { type: String, default: 'order' }
  },
  emits: ['closeModal'],
  computed: {
    sections() {
      return [
        {
          key: 'order',
          label: this.$t('...section.order'),
          steps: [
            { title: this.$t('...'), desc: this.$t('...'), images: [imgCreate], warning: this.$t('...') }
          ]
        }
      ]
    }
  }
}
</script>
```

- มีส่วนเดียว = ไม่แสดงแท็บ · หลายส่วน = แยกแท็บ เลขขั้นนับต่อเนื่องข้ามแท็บ
- `initialSection` = ส่วนที่ตรงกับหน้าที่กดเปิด · เปิดใหม่ทุกครั้งกลับมาที่ส่วนนี้
- `image` (รูปเดียว) หรือ `images: []` (หลายรูปเรียงลง) และ `warning` ไม่บังคับ · alt ของรูป = `title` ของขั้น
- `desc` หลายบรรทัดได้ (`\n` หรือ array) — หนึ่งการกระทำต่อหนึ่งบรรทัด
- ท้ายแท็บที่ไม่ใช่แท็บสุดท้ายมีปุ่มไปส่วนถัดไปให้เอง · ข้อความปุ่มส่งผ่าน prop `nextLabel: ({ key, label, number }) => this.$t(...)`
- ขนาด modal / ระยะห่าง / สี เป็นของตัวกลางและ `modal-view` — ห้ามใส่ padding หรือ style เพิ่ม
- ข้อความทั้งหมดผ่าน `$t()` ครบ th/en

### กติกาเนื้อหา (ผู้อ่านไม่ใช่สายเทคนิค)

- เรียกชื่อปุ่ม/ช่องตาม label บนจอจริงของภาษานั้นเสมอ แล้วตามด้วยเลข เช่น กดปุ่ม "ค้นหา" (เลข 1 ในรูป) · ไม่ใช้คำว่า "หมุด" · ปุ่มที่มีแต่ไอคอนให้บรรยายสี รูป และตำแหน่ง
- คำเตือนอยู่ก่อนรูป (ตัวกลางจัดให้ — ใส่ใน `warning` ไม่ฝังท้าย `desc`)
- ตัวหนังสือในรูปต้องอ่านออกที่ความกว้าง modal — ครอปเฉพาะส่วนที่พูดถึง

---

## 3. ที่เก็บ Screenshot

```
src/assets/manuals/<feature-name>/NN-ชื่อ.png
```

ต้อง import แบบ static เสมอ ห้ามใช้ path string ใน template
