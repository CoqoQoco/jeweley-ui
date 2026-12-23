# CLAUDE.md

This file provides guidance to Claude Code when working with code in this repository.

---

## Workflow Rule

**ทุก task → เสนอ Plan ก่อนเสมอ → รอ confirm → ค่อย implement**

---

## Development Commands

```bash
npm run dev       # Start development server
npm run build     # Build for production
npm run lint      # Run ESLint with auto-fix
npm run format    # Format code with Prettier
```

## Docker

```bash
docker build . -t jewelry-ui
docker run -d -p 8080:80 jewelry-ui
```

---

## Tech Stack

- **Vue 3** + Options API + Vite
- **Pinia** (state management) + **Vue Router** (role-based)
- **PrimeVue** (UI components) + **Vue i18n** (Thai/English)
- **SCSS**: `variable.scss`, `mixin.scss`, `responsive-style/web|mobile/`

---

## Directory Map

```
src/
├── axios/          ← axios config + error/loading interceptors (axios-helper.js)
├── assets/scss/
│   ├── custom-style/       ← ❌ Legacy — Do NOT modify
│   └── responsive-style/   ← ✅ New styles (web/ + mobile/)
├── components/prime-vue/   ← Generic PrimeVue wrappers
├── router/
│   ├── web/        ← Tablet & Desktop routes
│   └── mobile/     ← Mobile routes (/mobile/*)
├── services/alert/ ← sweetAlerts.js
├── stores/         ← Pinia stores
└── views/          ← Page components (organized by feature)
```

---

## Gotchas (Critical Rules)

| Rule | Why |
|---|---|
| ❌ ห้ามใช้ `try-catch` ครอบ API call | axios-helper.js จัดการ error อัตโนมัติ |
| ❌ ห้าม `this.loading = true/false` | axios-helper.js จัดการ loading อัตโนมัติ |
| ❌ ห้ามใช้ `alert()` / `confirm()` native | ใช้ sweetAlerts service เสมอ |
| ❌ ห้าม modify `custom-style/standard-form.scss` | Legacy — ห้ามแตะ |
| ✅ ใช้ kebab-case ชื่อไฟล์ component เสมอ | ยกเว้น `*Generic.vue` และ `File*.vue` |
| ✅ ตรวจ native-call-policy ก่อนเขียน input/button/table | ใช้ generic component แทนเสมอ |
| ✅ ตาราง DataTable ต้องใช้ `DataTableWithPaging` เท่านั้น | ห้ามใช้ `<table>` HTML หรือ PrimeVue DataTable ตรงๆ |
| ❌ ห้าม hardcode ข้อความไทยในโค้ดใหม่ | ใช้ `$t('common.btn.*')` / `$t('common.field.*')` |
| ❌ ห้าม hardcode สี/px ใน SCSS ใหม่ | ใช้ token `var(--sp-*)`, `var(--radius-*)`, `var(--base-*)` |
| ✅ Migration loop: แตะหน้าไหน → ใช้ token+generic+$t+composable ในไฟล์นั้น | ดู ui-implementer agent |
| ✅ ออกแบบ/แก้ UI → ยึด `docs/design-system.md` (source-of-truth); เพิ่ม pattern ใหม่ต้องอัปเดต Decision Log | มาตรฐาน design กลาง |
| ✅ เว็บ prod ส่ง CSP จาก `public/staticwebapp.config.json` — เพิ่มที่อยู่ภายนอกใหม่ (API/CDN/blob/bridge/iframe/font) ต้องแก้ CSP ทุกก้อนในไฟล์นั้น (globalHeaders + route `/oauth/*` + `/graph-*.html` สองตัว) ในใบเดียวกัน | vite dev ไม่ใช้ header ชุดนี้ จึงพังแค่บน prod · `unsafe-eval` ค้างไว้เพราะ vue-i18n 9.2.2 (ถอดใน TK202612230001) (TK202612030032) |

---

## Skills Reference

รายละเอียดทั้งหมดอยู่ใน `.claude/skills/`:

| Skill | ใช้เมื่อ |
|---|---|
| `md-instruction` | เขียน/แก้ไขไฟล์ .md |
| `alert-system` | แสดง popup, confirm, error |
| `error-handling` | API call, async function |
| `responsive-web` | Web layout, responsive classes |
| `mobile-dev` | Mobile component, iOS safe area |
| `image-system` | แสดงรูป, PDF images |
| `generic-components` | CalendarGeneric, AutoComplete, MultiSelectGeneric, CheckboxGeneric + Generic UI ชุดใหม่ |
| `modal-system` | สร้าง Modal, popup, dialog |
| `pdf-system` | สร้าง PDF, export เอกสาร |
| `excel-system` | export Excel, .xlsx, ExcelHelper, document builder |
| `ui-layout` | Page header, card section, form row, button spacing |
| `user-manual` | สร้างปุ่มคู่มือ + manual modal พร้อม screenshot |
| `chrome-mcp-testing` | ทดสอบ UI ด้วย chrome MCP, สร้าง/รัน test case, verify feature, reproduce bug |
| `design-system` | Token spacing/radius/shadow/typography/color, mixins, button class + สี, icon-only rule |
| `native-call-policy` | ตาราง ❌→✅ ทุก native element/PrimeVue/alert/localStorage |
| `i18n-system` | namespace common.btn/field/label, $t(), setLocale, เพิ่ม key ใหม่ |
| `composables` | useDataTablePaging mixin, confirmThenSubmit helper |
| `code-structure` | naming kebab-case, props best practices, เกณฑ์แตก component, Options API, folder layout |
