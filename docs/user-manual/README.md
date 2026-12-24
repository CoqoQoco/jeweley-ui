# คู่มือการใช้งานระบบ jeweley-ui

index สำหรับคู่มือผู้ใช้ปลายทาง (end-user manual) ต่อ feature

> คู่มือแต่ละหน้าสร้างตาม `user-manual` skill: `@.claude/skills/user-manual/SKILL.md`
> วิธีสร้างคู่มือใหม่ดูที่ section "วิธีเพิ่มคู่มือ feature ใหม่" ด้านล่าง

---

## รายการคู่มือ

| Feature | ไฟล์คู่มือ | สถานะ |
|---|---|---|
| ย้าย Location สินค้า | `src/views/stock/move-location/modal/manual-view.vue` | ✅ มีอยู่แล้ว |
| ใบสั่งขาย → ใบแจ้งหนี้ → ใบกำกับภาษี | `src/views/sale/manual/sale-flow-manual-view.vue` | ✅ มีอยู่แล้ว |
| (รอเพิ่มตาม module ที่ migrate) | — | ⬜ |

---

## วิธีเพิ่มคู่มือ Feature ใหม่

คู่มือแต่ละ feature ประกอบด้วยปุ่ม "คู่มือ" (`ButtonGeneric variant="outline"` icon `bi-journal-text`) กับไฟล์คู่มือที่ส่ง `sections` เข้า `StepManualGeneric` (ห้ามก๊อป template/style ของคู่มือเดิม)

ดูตัวอย่างเต็มที่: `src/views/sale/manual/sale-flow-manual-view.vue`
ดูรายละเอียด pattern ทั้งหมด: `@.claude/skills/user-manual/SKILL.md`

---

## โครงสร้าง Screenshot

```
src/assets/manuals/
├── move-location/          ← มีอยู่แล้ว
│   ├── 01-list.png
│   ├── 02-select.png
│   └── ...
└── <feature-name>/         ← เพิ่มเมื่อสร้างคู่มือใหม่
    ├── 01-step1.png
    └── 02-step2.png
```
