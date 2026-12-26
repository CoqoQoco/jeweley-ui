---
name: generic-components
description: Generic wrapper components ทั้งหมด — ตรวจก่อนใช้ native HTML หรือ PrimeVue ตรงๆ และสร้าง generic wrapper ถ้ายังไม่มี — ดู native-call-policy skill สำหรับตารางครบ
---

# Generic Components

**กฎ**: ก่อนเขียน native element หรือ PrimeVue ตรงๆ → ตรวจตารางนี้ก่อน (ดู `native-call-policy` skill สำหรับตารางครบ)

---

## Generic UI Components (`src/components/generic/`)

โค้ดใหม่ใช้ component เหล่านี้แทน native element — ใช้ `ButtonGeneric` แทน `<button>`, `InputTextGeneric` แทน `<input>` เสมอ

| Component | ไฟล์ | หน้าที่ |
|---|---|---|
| `InputTextGeneric` | `InputTextGeneric.vue` | wrap `<input class="form-control">` — padding sync กับ DropdownGeneric; props: `modelValue`, `type`, `placeholder`, `disabled`, `readonly`, `required`, `trim`, `bgInput`, `step`(null), `min`(null), `max`(null), `maxlength`(null), `icon`('')(Bootstrap icon class เช่น `'bi-telephone-fill'` — leading icon ฝังในช่อง), `iconPosition`('left'); emits: `update:modelValue`, `blur`, `focus` |
| `TextareaGeneric` | `TextareaGeneric.vue` | wrap `<textarea class="form-control">` — resize: vertical; props: `modelValue`, `rows`(3), `placeholder`, `disabled`, `required`, `maxlength`; emits: `update:modelValue` |
| `ButtonGeneric` | `ButtonGeneric.vue` | wrap `<button class="btn btn-sm btn-*">` — variant map: main/outline/green/red/dark/sub-main/plain; props: `variant`, `icon`, `label`, `type`, `disabled`, `loading`, `block`; emits: `click` |
| `FormFieldGeneric` | `FormFieldGeneric.vue` | label + required marker + error msg + slot; เมื่อ `error` ไม่ว่าง → wrapper มี class `form-field--invalid` (กรอบแดง `--base-red` ที่ control ข้างใน ทุกชนิดช่อง — CSS กลางใน main.scss), `<small>` มี `role="alert"`, control แรกใน slot ได้ `aria-invalid`/`aria-describedby` (Core Principle #17); props: `label`, `required`, `error`, `inputId`(''  — เมื่อส่งมา render `<label :for="inputId">` แทน `<span>`, ต้องส่ง `id` ตรงกันให้ input ลูกเอง), `tip`('' — เมื่อส่งมา เรนเดอร์ `InfoTipGeneric` ต่อท้าย label — คำอธิบายเสริม ไม่นับเป็น label ซ้ำ) |
| `InfoTipGeneric` | `InfoTipGeneric.vue` | ไอคอน ⓘ (`bi-info-circle`, สีจาง token) เปิด tooltip เมื่อ hover/โฟกัสคีย์บอร์ด — CSS-only ล้วน (ไม่มี tooltip library/PrimeVue Tooltip directive ในโปรเจกต์); ใช้แปะข้างหัวข้อ/แถวข้อมูล/ปุ่มที่ต้องการคำอธิบายสั้นๆ โดยไม่กินพื้นที่ถาวรบนจอ — **ไม่ได้ผูกกับ `SectionCardGeneric` อัตโนมัติ** วางเองผ่าน slot/inline ที่ต้องการ หรือใช้ผ่าน `SectionCardGeneric :titleTip` / `FormFieldGeneric :tip` / `ToggleGroupGeneric options[].title`/`RangePresetGeneric :helpText`; props: `text`(String, required — ขึ้นบรรทัดใหม่ได้ด้วย `\n`, ให้สั้น ≤2 บรรทัด), `position`('top'\|'bottom'\|'left'\|'right', default 'top') |
| `PageHeaderGeneric` | `PageHeaderGeneric.vue` | back btn วงกลม + title + border-bottom; props: `title`, `backRoute`; slot: `#actions` (ปุ่มฝั่งขวา เช่นหน้า detail/edit — ถ้าไม่ส่ง layout เหมือนเดิม); emits: `back` |
| `SearchBarGeneric` | `SearchBarGeneric.vue` | search bar 4-section (pageTitle + fields + actions); props: `title`, `description`, `icon`; slots: `#header-actions` (ปุ่มมุมขวาบน filled header — หลายปุ่ม, width เท่ากัน grid 1fr, default btn-green; ปุ่มมี label ได้), `#fields`, `#actions-left`, `#actions-right`; emits: `search`, `clear` |
| `SectionCardGeneric` | `SectionCardGeneric.vue` | card: card-base mixin + optional pageTitle; props: `title`, `description`(filled mode), `icon`, `accent`('main'\|'green'\|'warning', legend + dashboard mode), `headerStyle`('underline'\|'legend'\|'filled'\|'dashboard', default 'underline' — `dashboard` = หัวข้อ+เส้นคั่นเท่านั้น ไม่มีกรอบ/พื้นครอบ ไม่มี card-base ใช้กับกลุ่ม KPI บน dashboard ที่การ์ดลูก เช่น `StatCardGeneric` มีกรอบของตัวเองอยู่แล้ว กันกรอบซ้อน 2 ชั้น), `titleTip`('' — เรนเดอร์ `InfoTipGeneric` ต่อท้าย title, **legend mode เท่านั้น**); slots: default, `#header-actions` (filled + dashboard mode — forward ไป pageTitle rightSlot ใน filled mode, ต่อท้ายเส้นคั่นใน dashboard mode) |
| `StatCardGeneric` | `StatCardGeneric.vue` | KPI tile (icon circle + value + label) — สกัดจาก ticket-dashboard `.kpi-card`; props: `icon`(required), `value`, `label`, `subLabel`(''  — ข้อความเสริมเล็กๆ ใต้ label เช่น เศษส่วนตรวจสอบได้ '12/50'), `variant`('main'\|'warning'\|'green'\|'grey', default 'main'), `loading`(false — แสดงแถบเทา skeleton แทน value/subLabel, label ยังโชว์ปกติ); consumer wrap หลายใบใน CSS grid เอง |
| `DrawerGeneric` | `DrawerGeneric.vue` | slide panel ขวา (Teleport to body, backdrop + Esc/✕ ปิด) ที่ `FilterPanelGeneric`/`TargetDrawer`/modal พิมพ์ใช้ร่วมกัน; ขณะ `show` จะล็อกการเลื่อนหน้าหลังฉากผ่าน `lockBodyScroll()` (`src/services/utils/scroll-lock.js` — ตัวนับกลาง คืนค่า overflow/padding เดิม + ชดเชยความกว้าง scrollbar) และ panel มี `overscroll-behavior: contain`; props: `show`, `title`, `width`('480px'), `clickToClose`, `isShowActionPart`, `headerVariant`('main'), `sideShow`, `sideWidth`; emits: `close` |
| `FilterPanelGeneric` | `FilterPanelGeneric.vue` | thin wrapper รอบ `DrawerGeneric` สำหรับ panel ตัวกรองแบบ Dashboard v2 (ปุ่ม "ตัวกรอง (n)" เปิด slide panel แทน `SearchBarGeneric` เต็มความกว้าง เมื่อ filter เกิน ~4 ช่อง) — **ไม่ถือค่าตัวกรองเอง**: parent สร้าง draft (สำเนาค่าที่ apply อยู่) แล้ว bind field ใน slot ตรงกับ draft นั้น ปิด panel โดยไม่กด "ใช้ตัวกรอง" (Esc/✕/backdrop) = ทิ้ง draft; props: `show`(required), `title`(''), `width`('420px', ≤768px บังคับ 100vw ด้วย CSS); slots: `#global` (ฟิลด์ใช้กับทุกหมวด — ไม่ส่ง = ซ่อนทั้ง label "ใช้กับทุกหมวด" และ block นี้ไปเลย ไม่ใช่แค่ field ว่าง, ใช้เมื่อ topic tab นั้นไม่มี filter ร่วมกับหมวดอื่น), `#section-title`/`#section` (ฟิลด์เฉพาะหมวดที่เปิดอยู่ — ไม่ส่งสอง slot นี้ = ไม่แสดงกลุ่มนี้เลย); action partในตัว: `[ล้าง]`(outline) ซ้าย / `[✓ ใช้ตัวกรอง]`(main) ขวา; emits: `apply`, `clear`, `close` |
| `ActiveFilterChipsGeneric` | `ActiveFilterChipsGeneric.vue` | แถว chip แสดงค่าตัวกรองที่ใช้อยู่ใต้ header (คู่กับ `FilterPanelGeneric`) — ไม่ render อะไรเลยเมื่อ `chips` ว่าง; props: `chips`(required, Array ของ `{ key, label, value, dimmed? }` — `label` เว้นว่างได้ถ้าไม่ต้องการ prefix, `dimmed:true` = ตัวกรองนี้ไม่มีผลกับหมวดที่เปิดอยู่ → opacity .45 + tooltip); แต่ละ chip = outline teal (border/text `var(--base-green)`) + ปุ่ม ✕ ลบทีละตัว, ท้ายแถวมีปุ่ม "ล้างทั้งหมด"; emits: `remove(key)`, `clear-all` |
| `RangePresetGeneric` | `RangePresetGeneric.vue` | segmented date-range presets `[1M][3M][6M][1Y]` (`ToggleGroupGeneric` ภายใน — ปุ่มแต่ละอันมี `title` ต่อ preset จาก i18n `common.rangePreset.title.*` ในตัว) + ข้อความช่วงที่ resolve แล้วต่อท้าย (`DD/MM/YYYY – DD/MM/YYYY`) — ใช้วางในแถบเครื่องมือ (toolbar) ของ dashboard แทนเปิด filter panel ทุกครั้งที่อยากเปลี่ยนช่วงเวลา; **controlled component** — ไม่ถือ state เอง รับ `modelValue.preset` ตรงกับ option ไหนก็ highlight ปุ่มนั้น, preset `'custom'` (เช่น ตั้งจาก `DateRangeGeneric` ในแผงตัวกรองแล้ว apply) = ไม่ highlight ปุ่มไหนเลย (พฤติกรรมเดิมของ `ToggleGroupGeneric` เมื่อไม่มี option ตรงกับ modelValue); props: `modelValue`(required, `{ preset: '1m'\|'3m'\|'6m'\|'1y'\|'custom', start: Date, end: Date }`), `ariaLabel`(''), `helpText`('' — เมื่อส่งมา เรนเดอร์ `InfoTipGeneric` ต่อท้ายข้อความช่วง); emits: `update:modelValue({preset,start,end})` — ยิงเฉพาะตอนกดปุ่ม preset เท่านั้น (ไม่ยิงตอนแค่แสดงผล custom) — pure logic คู่กันที่ `src/services/utils/range-presets.js` (+ spec): `resolvePresetRange(preset)`→`{start,end,bucket}` (1m/3m=week, 6m/1y=month, ขอบเขตวันตามเวลาไทย), `resolveCustomBucket(start,end)` (≤92 วัน=week, เกิน=month), `buildDefaultRangeState()` (default preset **3m**), `parseRangeQuery`/`rangeToQuery`/`clearedRangeQueryKeys` (URL query **ไม่มี prefix** — `?range=3m` หรือ `?start=&end=` สำหรับ custom — เจตนาให้เป็น infra กลางข้ามหน้า แยกจาก query key เฉพาะของแต่ละ tab) |
| `DashboardHeaderGeneric` | `DashboardHeaderGeneric.vue` | dashboard header: icon + title/subtitle + ปุ่ม refresh; props: `title`, `subtitle`, `icon`('bi-clipboard-data'), `showRefresh`(true); slot: `#controls` (วางก่อนปุ่ม refresh เช่น DropdownGeneric period); emits: `refresh` |
| `TabViewGeneric` | `TabViewGeneric.vue` | wrap PrimeVue `TabView`/`TabPanel` + custom grouped nav bar (ทำเอง ไม่ใช้ PrimeVue nav header ตรงๆ — ซ่อนด้วย `.p-tabview-nav-container{display:none}`); รองรับ group divider (`tabs[].group` + `groupLabel`) และ lazy "mount ครั้งเดียวแล้วค้าง" ของจริง (ใช้ `visited` Set ควบคุมเอง ไม่พึ่ง PrimeVue `:lazy` เพราะ PrimeVue unmount ทุกครั้งที่สลับแท็บออกซึ่งทำให้ filter/สถานะภายในแท็บหาย); props: `modelValue`(required, String — v-model แท็บที่เลือก, ผูก query string ได้), `tabs`(required, Array ของ `{ value, label, group?, groupLabel? }`), `lazy`(true), `variant`('underline' default | 'segmented' = ปุ่มต่อกันพื้นเขียวเมื่อเลือก look เดียวกับ ToggleGroupGeneric แต่ใหญ่สุด `fs-lg` ตัวหนา — ซ่อน groupLabel; opt-in เฉพาะหน้า executive); slots: 1 slot ต่อ 1 tab โดยใช้ `tab.value` เป็นชื่อ slot; emits: `update:modelValue` |
| `StepManualGeneric` | `StepManualGeneric.vue` | modal คู่มือแบบการ์ดขั้นตอน (ใช้ `modal-view` 900px + `TabViewGeneric`); props: `isShow`, `title`, `sections` (`[{ key, label, steps: [{ title, desc, image?, images?, warning? }] }]`, `desc` หลายบรรทัดได้), `initialSection` (key), `nextLabel` (ข้อความปุ่มไปส่วนถัดไปท้ายแท็บ); มีส่วนเดียวไม่แสดงแท็บ; เลขขั้นต่อเนื่องข้ามแท็บ; emits: `closeModal` — ดู skill `user-manual` |
| `ToggleGroupGeneric` | `ToggleGroupGeneric.vue` | segmented toggle (สกัดจาก gold-loss-dashboard `.group-by-toggle`) — render `role="tablist"` + native `<button role="tab">` ภายใน (อนุญาตในตัว generic); props: `modelValue`(String\|Number, required), `options`(Array ของ `{ value, label, title?, icon? }`, required — `title` optional: native tooltip attribute ต่อปุ่ม, `icon` optional: bootstrap icon class นำหน้า label), `ariaLabel`(''), `disabled`(false), `size`('md' default \| 'sm' = ปุ่มเล็ก `fs-sm` สำหรับแถวลำดับชั้นล่าง), `tone`('green' default = พื้นเขียวเดิม \| 'main' = ปุ่มที่เลือกพื้น `--base-font-color` โทน maroon — ใช้กับ toggle โหมดทำงาน เช่น เพิ่ม/เอาออก); มี `:focus-visible` ring (ไม่แสดงกรอบ focus ตอนคลิกเมาส์); emits: `update:modelValue` |
| `SourceStripGeneric` | `SourceStripGeneric.vue` | แถบคาดบอก "ต้นทางข้อมูล" ของหน้า/แท็บที่รวมข้อมูลจากหลายต้นทาง (เช่น gold-loss-dashboard: PLAN vs SLIP) — บอกที่มา/คีย์จากหน้าไหน/นับอะไร + ปุ่ม ⓘ กางคำอธิบายยาว; props: `source`(required, `'plan'\|'slip-tang'\|'slip-setter'\|'slip'\|'both'` — `'slip'` = ทั้ง 2 แผนก (tang+setter) รวมกัน); ข้อความทั้งหมดมาจาก i18n `goldLossDashboard.sourceStrip.*` (ไม่มี slot — บังคับให้ทุก source ต้องมีข้อความกำกับใน i18n) |
| `BarcodeGeneric` | `BarcodeGeneric.vue` | render CODE128 (JsBarcode) ลง `<svg>` ล้วน — wrap JsBarcode ด้วย try/catch + fallback ข้อความเมื่อ value ว่าง/encode ไม่ได้; props: `value`(''), `format`('CODE128'), `width`(2), `height`(80), `displayValue`(true), `margin`(10); method (เรียกผ่าน ref): `toPngDataUrl()` → `Promise<string>` PNG data URL พื้นขาว |
| `CameraScanGeneric` | `CameraScanGeneric.vue` | กล้องเต็มจอสแกนบาร์โค้ด/QR (html5-qrcode, `Teleport to="body"`, fixed z-index 1000) — fallback chain กล้องหลัง exact→loose→any, dedup 1500ms, torch toggle (แสดงเมื่อมี), หยุดกล้องอัตโนมัติเมื่อ `visibilitychange`/เปลี่ยน route; props: `visible`(Boolean), `title`('' → fallback `$t('common.scan.title')`), `hint`('' → fallback `$t('common.scan.hint')`); emits: `detect(code)`, `close`; ไม่มี logic โดเมน (เพิ่มตะกร้า/ค้นสินค้า) — caller จัดการเองผ่าน `@detect` |
| `BarcodeButtonGeneric` | `BarcodeButtonGeneric.vue` | ปุ่ม icon-only (`bi-upc`) เปิด `ModalView` แสดง `BarcodeGeneric` + ปุ่มดาวน์โหลด PNG/พิมพ์ (client-side ล้วน ผ่าน hidden iframe, ไม่พึ่ง Zebra print service); props: `value`(''), `title`(''), `disabled`(false) — disabled อัตโนมัติเมื่อ `value` ว่าง |
| `JpgDropZoneGeneric` | `JpgDropZoneGeneric.vue` | Drag & drop + click-to-pick JPG upload zone — บีบอัดด้วย `compressOptimalImage` แล้ว preview อัตโนมัติ; ควบคุมด้วย `v-if` จากฝั่ง parent เสมอ (ไม่ใช่ `v-show`) เพื่อให้ `beforeUnmount` revoke object URL กัน memory leak; props: `modelValue`(File\|null, v-model), `previewUrl`(String\|null, v-model:previewUrl), `disabled`(false), `dropLabel`(required), `browseLabel`(''), `hintLabel`(''), `formatWarningLabel`(required — ข้อความ warning เมื่อไฟล์ไม่ใช่ jpg/jpeg); emits: `update:modelValue`, `update:previewUrl`, `clear` |
| `ActionMenuGeneric` | `ActionMenuGeneric.vue` | ปุ่ม trigger (`ButtonGeneric`) + PrimeVue `Menu` popup (`:popup="true"`, `appendTo="body"`) — ใช้รวมปุ่มที่ทำหน้าที่คล้ายกันหลายปุ่มเป็นเมนูเดียว (เช่น header action bar); มี label → เติม chevron `bi-chevron-down` ให้อัตโนมัติ, ไม่มี label → icon-only ต้องส่ง `title`; props: `label`(''), `icon`(''), `items`(required), `variant`('outline'), `disabled`(false), `title`(''); `items` รองรับ 3 shape ผสมกันได้ (PrimeVue Menu v3 native): (1) item ปกติ `{key, label, icon, command, disabled, hint, danger}` — render ผ่าน `#item` slot (icon คอลัมน์คงที่ 1.25rem, `hint` บรรทัดเล็กใต้ label, `danger:true` = label สีแดง + icon ขึ้น chip วงกลม 28px พื้น `--status-cancelled-bg`/icon `--base-red` + hover/focus พื้นแดงอ่อนทั้งแถว (chip กลับสีเป็นพื้นแดงทึบ/icon ขาว), `disabled:true` = label จาง .75 / icon จาง .5 / `hint` ไม่จาง (ใส่เหตุผลที่ล็อกใน `hint`) + command ไม่ทำงาน — PrimeVue Menu จัดการเอง); (2) separator `{separator: true}` (PrimeVue render `<li role="separator">` เอง); (3) group `{key, label, items: [...]}` — render label ผ่าน slot `#submenuheader` (section label เล็กจาง) แล้ว flatten children ด้วย `#item` slot เดียวกัน; popup `min-width: 260px` / `max-width: 340px`; ไม่มี emits — ใช้ `item.command` ต่อรายการ |
| `CopyButtonGeneric` | `CopyButtonGeneric.vue` | ปุ่มคัดลอกข้อความลงคลิปบอร์ด — `ButtonGeneric` + ไอคอน `bi-clipboard` → `bi-check2` และข้อความ "คัดลอกแล้ว" (ค้าง `resetMs`) พร้อม `aria-live="polite"`; คัดลอกไม่ได้ (navigator.clipboard ถูกปฏิเสธ → ลอง `execCommand` ต่อ) → emit `fail` ให้ parent เลือกข้อความที่แสดงอยู่ให้ผู้ใช้คัดลอกเอง (ข้อความที่ copy ต้องเป็นข้อความเลือกได้เสมอ); props: `value`(required), `label`(''→`common.btn.copy`), `copiedLabel`(''→`common.btn.copied`), `variant`('outline'), `disabled`(false), `resetMs`(2000); emits: `copied`, `fail` |
| `MarkdownViewGeneric` | `MarkdownViewGeneric.vue` | แสดง markdown (marked → DOMPurify whitelist · HTML ดิบเป็นตัวอักษร · properties → chip · callout `[!warning\|note\|info]` · checklist เป็นข้อความ); ลิงก์เลข TK + popover ต้องส่ง `loadSummaries` + `summaryRoute` (โหลดไม่ได้/ไม่พบ = ข้อความธรรมดา, cache อยู่กับ instance), `![[ชื่อ]]` ต้องส่ง `docs`; props: `text`, `docs`, `docHint`, `loadSummaries`, `summaryRoute`, `maxHeight`('none'); slot `#summary="{ summary }"`; emits: `open-doc` |
| `DocCardGeneric` | `DocCardGeneric.vue` | การ์ดเอกสารแนบ (ชนิด mock/read/screenshot + ชื่อ + เวอร์ชัน · วันที่ · อนุมัติแล้ว) เป็นปุ่มทั้งใบ; props: `doc`, `selected`(null = ไม่ใช่ตัวเลือก), `hint`; emits: `select(doc)` |
| `DocViewerGeneric` | `DocViewerGeneric.vue` | เปิดเอกสารใน iframe `sandbox="allow-scripts allow-popups"` (ห้าม `allow-same-origin`): สลับเวอร์ชัน, โหลดใหม่, เต็มจอ, mock = อนุมัติ + เทียบกับจอจริง; props: `versions`, `screenshots`, `loadLink(docId) → Promise<url\|null>`(required); emits: `approve(doc)` |
| `PriceInputGeneric` | `PriceInputGeneric.vue` | ช่องกรอกราคาที่อ่านง่าย — ไม่โฟกัสแสดงตัวคั่นหลักพัน, ใต้ช่องแสดงจำนวนเงินเป็นตัวหนังสือ (TH: คำอ่านบาท จาก `convertAmountToThaiText`, EN: `1,000 THB`); emit Number (ว่าง = `''`); ใช้คู่ mixin `usePriceCheckConfirm` + `modal/price-outlier-confirm-modal.vue` ตรวจราคาผิดปกติก่อนบันทึก (`StockProduct/PriceCheck`, logic ที่ `services/helper/price-check/`); props: `modelValue`, `placeholder`('0.00'), `disabled`, `required`, `showWords`(true); attrs (เช่น `style`) forward ไป `<input>`; method: `focus()`; emits: `update:modelValue`, `blur`, `focus` |
| `PriceInputGroupGeneric` | `PriceInputGroupGeneric.vue` | ชุดกรอกราคา catalog (สกุลเงิน THB/USD + ราคาเต็ม + ส่วนลดโหมด ราคา\|% + ราคาขาย read-only ในโหมด % + preview + error 'Sale must be ≤ Full'); logic อยู่ที่ `src/services/helper/catalog-price.js` (+ spec); props: `item`(Object `{priceFull, priceSale, priceCurrency, priceMode?, pricePercent?}` — `priceMode`/`pricePercent` เป็น state UI ห้ามส่ง API), `part`('all'\|'currency'\|'full'\|'discount'\|'sale', default 'all' — แยกเป็นคอลัมน์ตารางได้ ใช้ 1 instance ต่อคอลัมน์), `disabled`(false); emits: `update(patch)` — parent merge patch เข้า item เอง |

## Insight Components (`src/components/insight/`)

ใช้เฉพาะหน้า "4-part insight" (ปัญหาที่เกิดแล้ว/คาดการณ์/วิธีแก้/รายงาน) — เริ่มที่ Production Insight (`src/views/production/insight/`) ออกแบบให้ reusable ต่อหมวดอื่น (ขาย/คลัง) ในอนาคต — pure logic ร่วมอยู่ที่ `src/components/insight/insight-helpers.js` (+ spec คู่กัน)

| Component | ไฟล์ | หน้าที่ |
|---|---|---|
| `InsightTabLayout` | `insight-tab-layout.vue` | โครง 4 ส่วนมาตรฐาน: header (title + status chip) → row1 `[ปัญหาที่เกิดแล้ว \| คาดการณ์]` 2 กล่อง legend เท่ากัน (≤1024px stack) → row2 วิธีแก้ (legend เต็มความกว้าง) → row3 slot `#report` (เต็มความกว้าง, เนื้อหา/id ของตัวเอง); แปล `code` → ข้อความผ่าน i18n `${i18nPrefix}.<CODE>` พร้อม params ในตัว (deptKey resolve ผ่าน `view.executive.department.*` ก่อนเสมอ) — [ดู ›] จาก `InsightFindingList` เลื่อนไปยัง DOM id `insight-report-<reportRef>` ที่เนื้อหาใน slot `#report` ต้องกำกับเอง; props: `title`(required), `status`(''\|'critical'\|'warning'\|'ok'), `problems`([]), `forecasts`([]), `actions`([]), `loading`(false), `i18nPrefix`('view.productionInsight.rules'); slot: `#report` |
| `InsightFindingList` | `insight-finding-list.vue` | severity icon + text + ปุ่ม `[ดู ›]` ต่อ finding — severity chip กรอบ 1px (critical `--base-red` / warning `--base-warning` / info `--base-green`, ไม่มีแถบสีด้านซ้าย); ว่างเปล่า = "ไม่พบปัญหา" + ไอคอนถูก; ไม่มี logic แปล i18n เอง (รับ `text` ที่ resolve มาแล้ว); props: `findings`(required, Array ของ `{key,severity,text,reportRef?}`), `loading`(false); emits: `goto-report(reportRef)` |
| `InsightActionList` | `insight-action-list.vue` | รายการวิธีแก้แบบมีเลขลำดับ (`<ol>`) + owner-role chip + "แก้ปัญหา: ..." บรรทัดเล็กจาง (ถ้ามี `relatedText`); ไม่มี logic แปล i18n เอง; props: `actions`(required, Array ของ `{key,text,ownerRoleLabel,relatedText?}`), `loading`(false) |

## PrimeVue Generic Components (`src/components/prime-vue/`)

| Component | ไฟล์ | หน้าที่ |
|---|---|---|
| `ChartGeneric` | `ChartGeneric.vue` | wrap global `<apexchart>` — merge default options (`chart.toolbar.show:false`, `colors:CHART_PALETTE`, `dataLabels.enabled:false`, `legend.position:'bottom'`) กับ props.options ด้วย lodash merge (props ชนะ) + built-in loading/empty state; `<apexchart>` bind `:key="` `${type}-${height}` `"` เพื่อ remount ทุกครั้งที่ type/height เปลี่ยน (กัน vue3-apexcharts destroy+re-init แข่งกับ watcher options/series แล้วกราฟหาย); empty check อ่าน data point ที่เป็น object (`{x,y,...}`) ผ่าน `.y` ได้ ไม่ใช่แค่ตัวเลขล้วน; props: `type`('donut'\|'bar'\|'area'\|'line'\|'pie', default 'donut'), `series`(required), `options`({}), `height`(320), `loading`(false), `emptyText`(''); slot: `#empty` |
| `CalendarGeneric` | `CalendarGeneric.vue` | Date picker พร้อม mobile-friendly styling; props เพิ่ม `inputId`(null — forward ไป PrimeVue Calendar prop `inputId` ตรงๆ, ใส่ id ให้ `<input>` จริงข้างในแทน wrapper `<span class="p-calendar">` — ใช้คู่กับ `FormFieldGeneric :inputId`) |
| `DateRangeGeneric` | `DateRangeGeneric.vue` | ช่วงวันที่เริ่มต้น-สิ้นสุด (CalendarGeneric ×2 + `.flex-group`) พร้อม validate start ≤ end + จำกัด maxRangeDays; props: `startDate`, `endDate`, `startPlaceholder`, `endPlaceholder`, `disabled`(false), `showButtonBar`(true), `maxRangeDays`(0=ไม่จำกัด); emits: `update:startDate`, `update:endDate`, `change` |
| `AutoCompleteGeneric` | `AutoCompleteGeneric.vue` | Autocomplete รองรับ API mode + static list; props เพิ่ม `inputId`(null — forward ไป PrimeVue AutoComplete prop `inputId` ตรงๆ, ใส่ id ให้ `<input>` จริงข้างในแทน wrapper) |
| `DropdownGeneric` | `DropdownGeneric.vue` | Dropdown select รองรับ options list + showClear; props เพิ่ม `inputId`(null — forward ไป PrimeVue Dropdown prop `inputId`, PrimeVue ใส่ id นี้ที่ `<span role="combobox">` ไม่ใช่ `<input>` จริง — **ห้ามคู่กับ `FormFieldGeneric :inputId`** เพราะ `<label for>` ชี้ `<span>` ไม่ได้ตามสเปค HTML ให้ปล่อย `FormFieldGeneric` ไม่มี `inputId` แล้วใช้ `ariaLabel` แทน), `ariaLabel`(null — forward ไป PrimeVue Dropdown prop `ariaLabel` → `aria-label` บน `<span role="combobox">`) |
| `MultiSelectGeneric` | `MultiSelectGeneric.vue` | Multi-select พร้อม chip display + filter; props: `modelValue`, `options`, `optionLabel`('label'), `optionValue`(null), `placeholder`, `showClear`, `filter`(true), `disabled`, `maxSelectedLabels`(2 — เลือกเกินนี้ยุบเป็น chip สรุป "เลือก N รายการ"; `0` = ไม่ยุบ), `selectedItemsLabel`('' → i18n `common.label.selectedCount`; ใช้ `{count}` แทนจำนวน); chip สรุปมี `title` แสดงชื่อรายการที่เลือกทั้งหมด; emits: `update:modelValue` |
| `CheckboxGeneric` | `CheckboxGeneric.vue` | Checkbox รองรับ binary (default) และ array mode; props: `modelValue`, `value`, `binary`(true), `label`, `disabled`, `disabledReason`('' — แสดงใต้ตัวเลือกเมื่อ disabled, ผูก aria-describedby กับ input; ดู design-system.md Locked Control); emits: `update:modelValue` |
| `RadioGroupGeneric` | `RadioGroupGeneric.vue` | Radio button group options-based; props: `modelValue`, `options`(array), `optionLabel`('label'), `optionValue`(null=whole option), `inline`(false=stacked/true=row), `disabled`, `disabledReason`('' — แสดงใต้กลุ่มเมื่อ disabled, ผูก aria-describedby กับ input); emits: `update:modelValue` |
| `ImagePreview` | `ImagePreview.vue` | แสดงรูปจาก Azure Blob (direct URL) |
| `ImagePreviewEmit` | `ImagePreviewEmit.vue` | แสดงรูปพร้อม emit blobPath |
| `DataTableWithPaging` | `DataTableWithPaging.vue` | DataTable พร้อม pagination |
| `UploadImage` | `UploadImage.vue` | Upload รูปเดียว — มี `compact` mode สำหรับ form/modal |

---

## InputTextGeneric — icon prop

```vue
<!-- icon ฝังซ้าย (leading) -->
<InputTextGeneric icon="bi-telephone-fill" type="tel" v-model.trim="form.tel" />
<InputTextGeneric icon="bi-envelope-check-fill" type="email" v-model.trim="form.email" />
<InputTextGeneric icon="bi-person-lines-fill" type="text" v-model.trim="form.contact" />

<!-- ไม่มี icon — render เหมือนเดิม (ไม่ regress) -->
<InputTextGeneric v-model="form.name" />
```

---

## CalendarGeneric

```vue
<CalendarGeneric
  v-model="selectedDate"
  dateFormat="dd/mm/yy"
  placeholder="เลือกวันที่"
  :showIcon="true"
  :showButtonBar="true"
  @date-select="onDateSelect"
/>
```

**หมายเหตุ**: v-model รับ `Date` object — ใช้ `formatISOString(date)` จาก `src/services/utils/dayjs.js` แปลงเป็น ISO string สำหรับ API

**a11y — label ต้องชี้ `<input>` จริง**: PrimeVue Calendar render เป็น `<span class="p-calendar"><input .../></span>` — ถ้าใส่ `id` ที่ตัว `CalendarGeneric`/`Calendar` ตรงๆ, id จะไปตกที่ `<span>` wrapper ไม่ใช่ `<input>` ทำให้ `<label for>` ชี้ผิดที่ (Chrome a11y warning) → ใช้ `inputId` แทน `id` เสมอเมื่อคู่กับ `FormFieldGeneric`:

```vue
<FormFieldGeneric :label="$t('common.field.date')" inputId="my-date">
  <CalendarGeneric inputId="my-date" v-model="form.date" />
</FormFieldGeneric>
```

---

## DateRangeGeneric

ใช้แทนการประกอบ `CalendarGeneric` ×2 + `.flex-group` มือ — เช่น ฟิลด์ "วันที่เริ่มต้น-สิ้นสุด" ในหน้า search bar

```vue
<DateRangeGeneric
  :startDate="form.start"
  :endDate="form.end"
  :startPlaceholder="$t('view.report.common.dateFrom')"
  :endPlaceholder="$t('view.report.common.dateTo')"
  :maxRangeDays="90"
  @update:startDate="form.start = $event"
  @update:endDate="form.end = $event"
/>
```

Props สำคัญ:
- `startDate` / `endDate` — v-model คู่ (Date object)
- `maxRangeDays` — จำกัดช่วงวันสูงสุด (0 = ไม่จำกัด) — เกินแล้วยิง `warning()` และไม่ commit ค่าใหม่
- ช่องหลังใช้ `:minDate="startDate"` บังคับ end ≥ start ในตัว (ไม่ต้องเขียน validate เอง)

Import:
```javascript
import DateRangeGeneric from '@/components/prime-vue/DateRangeGeneric.vue'
```

---

## AutoCompleteGeneric

### Static List Mode (master list ตายตัว)

```vue
<AutoCompleteGeneric
  :modelValue="currencyUnit"
  :staticOptions="CURRENCY_UNITS"
  :useStaticList="true"
  optionLabel="code"
  placeholder="เช่น US$, EUR"
  :forceSelection="false"
  customClass="currency-ac"
  @update:modelValue="onCurrencyChange"
>
  <template #option="{ option }">
    <span>{{ option.label }}</span>
  </template>
</AutoCompleteGeneric>
```

Props สำคัญ:
- `useStaticList: true` — กรองจาก `staticOptions` ไม่ call API
- `optionLabel` — field ที่ใช้กรองและแสดงใน input
- `forceSelection: false` — รับ free-text ได้
- `take` — จำนวนแถวที่ paging (API mode เท่านั้น, default `0` = ไม่ paging คืนทุกแถวที่ match — ระวังเวลาใช้กับ endpoint ที่มีข้อมูลเยอะ ให้ส่ง `:take="20"` เพื่อจำกัดผลลัพธ์)
- `inputId` — a11y: forward ไป PrimeVue AutoComplete prop `inputId` ตรงๆ ใส่ id ให้ `<input>` จริงข้างใน (แทน wrapper) — ใช้คู่กับ `FormFieldGeneric :inputId` แทนการใส่ `id` ตรงๆ
- `ariaLabel` — a11y: forward ไป PrimeVue AutoComplete prop `ariaLabel` (→ `aria-label` บน `<input>` จริง) — ใช้แทน `<label for>` เมื่อไม่มี label แสดงผล เช่น input ซ้ำหลายแถวใน DataTable cell (`:aria-label="$t('...')"`)

Handler เมื่อเลือก (emit เป็น full object):
```javascript
onCurrencyChange(value) {
  this.currencyUnit = typeof value === 'object' ? value.code : value
}
```

SCSS:
```scss
:deep(.currency-ac) {
  width: 100%;
  .p-autocomplete-input {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    font-size: 0.9rem;
  }
}
```

---

## DropdownGeneric

```vue
<DropdownGeneric
  :modelValue="modelForm.status"
  :options="STATUS_OPTIONS"
  optionLabel="label"
  optionValue="value"
  placeholder="ทั้งหมด"
  :showClear="true"
  @update:modelValue="update('status', $event)"
/>
```

Props สำคัญ:
- `options` — Array ของ objects (เช่น `[{ value: 'Draft', label: 'ร่าง' }]`)
- `optionLabel` — field ที่แสดงใน dropdown (default: `'label'`)
- `optionValue` — field ที่ใช้เป็น value (default: `null` = ส่ง full object)
- `showClear` — แสดงปุ่มล้างค่า (default: `false`)

**กฎ**: ใช้สำหรับ field ที่เลือกได้ค่าเดียวโดยธรรมชาติ (เช่น เลือกสาขา, สกุลเงิน) — **ห้ามใช้ใน filter ของหน้า list** → ใช้ `MultiSelectGeneric` แทน (Core Principle #11)

**a11y — Dropdown ไม่มี `<input>` จริง ห้ามใช้ `FormFieldGeneric :inputId`**: ต่างจาก Calendar/AutoComplete — PrimeVue Dropdown เอา prop `inputId` ไปใส่ที่ `<span role="combobox" tabindex="0">` (ไม่ใช่ `<input>`) `<label for>` ชี้ `<span>` ไม่ได้ตามสเปค HTML → browser ทิ้ง association ทันที (Chrome: `Incorrect use of <label for=...>`) ให้ทำแบบนี้แทน:

```vue
<FormFieldGeneric :label="$t('common.field.type')" :required="true">
  <DropdownGeneric inputId="my-type" :ariaLabel="$t('common.field.type')" v-model="form.type" :options="typeOptions" />
</FormFieldGeneric>
```

- **ไม่ส่ง `inputId` ให้ `FormFieldGeneric`** (ปล่อยให้ render เป็น `<span class="title-text">` แทน `<label for>`)
- ส่ง `ariaLabel` ให้ `DropdownGeneric` แทน — ได้ `aria-label` บน `<span role="combobox">` ตรงๆ เป็น accessible name
- `inputId` บน `DropdownGeneric` เก็บไว้ได้ตามปกติ (ใส่ id ให้ element เฉยๆ ไม่ผูก label แล้ว)

Import:
```javascript
import DropdownGeneric from '@/components/prime-vue/DropdownGeneric.vue'
```

---

## MultiSelectGeneric

```vue
<MultiSelectGeneric
  v-model="form.tags"
  :options="tagOptions"
  optionLabel="label"
  optionValue="value"
  placeholder="เลือกแท็ก"
  :filter="true"
/>
```

Props สำคัญ:
- `modelValue` — Array ของ value ที่เลือก
- `options` — Array ของ objects
- `optionLabel` — field ที่แสดง (default: `'label'`)
- `optionValue` — field ที่ใช้เป็น value (default: `null` = full object)
- `filter` — แสดง search filter (default: `true`)
- `showClear` — ปุ่มล้างค่า (default: `false`)
- `maxSelectedLabels` — เลือกเกินจำนวนนี้ยุบเป็น chip เดียว "เลือก N รายการ" (default: `2`; `0` = ไม่ยุบ แสดงทุก chip)
- `selectedItemsLabel` — ข้อความ chip สรุปเอง ใช้ `{count}` แทนจำนวน (default: i18n `common.label.selectedCount`)
- chip สรุปมี `title` (native tooltip) แสดงชื่อรายการที่เลือกทั้งหมดคั่นด้วย `, ` (resolve จาก `optionLabel`/`optionValue`)
- แสดงผลแบบ `display="chip"` อัตโนมัติ

**กฎ List Page Filter (Core Principle #11)**:
- ✅ filter ทุกตัวในหน้า list ต้องใช้ `MultiSelectGeneric` — ให้ผู้ใช้เลือกหลายค่าได้
- ✅ `data().filter` เริ่มต้นเป็น `[]` (ไม่ใช่ `null`)
- ✅ ส่ง API: `status: this.filter.status?.length ? this.filter.status : undefined`
- ✅ `onClear()` reset เป็น `[]` (ไม่ใช่ `null`)
- ❌ ห้ามใช้ `DropdownGeneric` สำหรับ filter ในหน้า list
- ⚠️ ข้อยกเว้น: หน้าที่มีค่าเริ่มต้นไม่ว่างต้องมีเหตุผลใน Decision Log และทำตาม `docs/design-system.md` Core Principle #15 (`defaultFilter()` ตัวเดียว, tooltip "คืนค่าเริ่มต้น", chip เห็นตั้งแต่โหลด, `emptyMessage` อิง `searchedStatus`, ห้ามซ่อนรายการที่ badge ชี้ถึง)
- ❌ `onClear()` reset เป็น `{ status: [] }` ในหน้าที่มีค่าเริ่มต้นไม่ว่าง (ต้องเรียก `defaultFilter()`)
- ❌ `emptyMessage` อ่าน `this.filter.status` (ค่าที่กำลังแก้ใน input) แทน `searchedStatus`
- ❌ ค่าเริ่มต้นที่ซ่อนรายการที่ badge unread นับ (badge นับ system comment ทุกสถานะ)

```javascript
function defaultFilter() {
  return { status: [1, 2], type: [], keyword: null }
}

export default {
  data() {
    return { filter: defaultFilter(), searchedStatus: defaultFilter().status }
  },
  computed: {
    emptyMessage() {
      return this.searchedStatus?.length ? this.$t('view.ticket.emptyFiltered') : null
    }
  },
  methods: {
    async fetchData() {
      const status = this.filter.status?.length ? this.filter.status : undefined
      this.searchedStatus = status || []
      const res = await this.ticketStore.searchTickets({ take: this.take, skip: this.skip, status })
      // ...
    },
    onClear() {
      this.filter = defaultFilter()
      this.resetPaging()
    }
  }
}
```

```vue
<BaseDataTable :emptyMessage="emptyMessage" ... />
```

ref: `src/views/ticket/manage/index-view.vue`

Import:
```javascript
import MultiSelectGeneric from '@/components/prime-vue/MultiSelectGeneric.vue'
```

**Required Field Feedback (Core Principle #17)**:
- ✅ ช่องบังคับในฟอร์มเดี่ยว: ส่งข้อความ i18n ผ่าน `FormFieldGeneric :error` — ได้ข้อความใต้ช่อง + กรอบแดงอัตโนมัติ (ห้ามเขียน scoped rule กรอบแดงเอง)
- ✅ ตรวจตอนกด save เท่านั้น · แก้ช่องแล้ว clear error ของช่องนั้นทันที · focus + scroll ช่องแรกที่ขาด · `warning()` เป็นตัวเสริม ไม่ใช่ตัวหลัก
- ✅ เซลล์ในตาราง: หลัง save ไม่ผ่านใช้ class `cell-invalid` + popup สรุปใบเดียว (ดู `docs/design-system.md` Editable Table Cell ข้อ 6)
- ❌ `<form>` ที่มี `required` native โดยไม่มี `novalidate` (bubble เบราว์เซอร์ดัก submit ก่อน validation ของแอป)

**ค่าที่ระบบเติม / ค่าที่ผู้ใช้แก้ทับ (Core Principle #18)**:
- ✅ ป้าย = ไอคอน (`bi-magic` ระบบเติม · `bi-pencil` แก้เอง) + ข้อความ i18n บอกแหล่ง วางใต้ control ใน slot ของ `FormFieldGeneric` (ตาราง = ในเซลล์เดียวกัน) · ข้อความล้วนไม่มีพื้นหลัง `--fs-base` สี `--base-sub-color` / `--base-font-color`
- ✅ แก้ทับ → ปุ่มคืนค่า `ButtonGeneric variant="plain"` icon-only `bi-arrow-counterclockwise` + `:title` + `aria-label`
- ❌ ใช้ `:error` / กรอบแดง / `:required` กับค่าที่ระบบเติม (ไม่ใช่ error ไม่ใช่ช่องบังคับ) · ป้ายพื้นสี / `--fs-sm` — ดู `docs/design-system.md` หัวข้อ System-filled Value

---

## CheckboxGeneric

### Binary mode (default — true/false)

```vue
<CheckboxGeneric v-model="form.isActive" label="เปิดใช้งาน" />
```

### Array mode (checklist)

```vue
<CheckboxGeneric
  v-model="form.selectedIds"
  :value="item.id"
  :binary="false"
  :label="item.name"
/>
```

Props สำคัญ:
- `modelValue` — Boolean เมื่อ `binary=true`, Array เมื่อ `binary=false`
- `value` — ค่าที่ push เข้า array เมื่อ `binary=false`
- `binary` — default: `true`
- `label` — label ข้างๆ checkbox
- สีใช้ `var(--base-font-color)` อัตโนมัติ

Import:
```javascript
import CheckboxGeneric from '@/components/prime-vue/CheckboxGeneric.vue'
```

---

## ตัวอย่าง Form ที่ใช้ Generic ครบ

**✅ Good — ใช้ generic ครบ:**
```vue
<template>
  <SectionCardGeneric title="ข้อมูลสินค้า">
    <div class="form-row two-col">
      <FormFieldGeneric :label="$t('common.field.name')" :required="true">
        <InputTextGeneric v-model="form.name" />
      </FormFieldGeneric>
      <FormFieldGeneric :label="$t('common.field.type')">
        <DropdownGeneric v-model="form.type" :options="typeOptions" :showClear="true" />
      </FormFieldGeneric>
    </div>
    <FormFieldGeneric label="แท็ก">
      <MultiSelectGeneric v-model="form.tags" :options="tagOptions" optionLabel="name" />
    </FormFieldGeneric>
    <CheckboxGeneric v-model="form.isActive" label="เปิดใช้งาน" />
    <div class="mt-3">
      <ButtonGeneric variant="main" icon="bi-save" :label="$t('common.btn.save')" @click="onSave" />
      <ButtonGeneric variant="outline" :label="$t('common.btn.cancel')" class="ml-2" @click="onCancel" />
    </div>
  </SectionCardGeneric>
</template>
```

**❌ Bad — native + hardcode ไทย:**
```vue
<template>
  <div class="section-card">
    <span class="title-text">ชื่อ <span class="text-danger">*</span></span>
    <input class="form-control" v-model="form.name" />
    <MultiSelect v-model="form.tags" :options="tagOptions" />
    <button class="btn btn-sm btn-main" @click="onSave">บันทึก</button>
  </div>
</template>
```

---

## UploadImage

**กฎ**: ทุกการ upload รูปเดียว (single file) ต้องใช้ `UploadImage` — ห้ามเขียน file input + preview เอง

มี 2 mode:

### Default mode (legacy — header แดง, ปุ่มเหลือง, preview 300×300)

ใช้ใน form/modal ที่ต้องการ UX แบบเก่า:

```vue
<UploadImage
  hight="400px"
  :reset="resetUpload"
  @onImportFile="onUploadImage"
/>
```

### Compact mode (สำหรับ form/modal ใหม่)

ใช้สำหรับ section card ที่ต้องการ button + thumbnail แนวนอน + validation alerts:

```vue
<UploadImage
  :modelValue="form.imageFile"
  :previewUrl="form.imagePreview"
  title="รูปสินค้า"
  accept="image/*"
  :maxSizeMB="5"
  :previewSize="150"
  :compact="true"
  :showClear="true"
  @update:modelValue="form.imageFile = $event"
  @update:previewUrl="form.imagePreview = $event"
  @clear="onImageClear"
/>
```

### Props

| Prop | Type | Default | คำอธิบาย |
|---|---|---|---|
| `modelValue` | File | `null` | v-model — File object ที่เลือก |
| `previewUrl` | String | `null` | v-model — preview URL (object URL หรือ data URL) |
| `title` | String | `''` | หัวข้อ section (compact mode เท่านั้น) |
| `accept` | String | `'.jpg, .png'` | accept attribute (เช่น `'image/*'`) |
| `maxSizeMB` | Number | `0` | ขนาดสูงสุด (MB) — 0 = ไม่ check |
| `previewSize` | Number | `300` | ขนาด preview (px, square) |
| `compact` | Boolean | `false` | เปิด compact layout (button + thumbnail แนวนอน) |
| `showClear` | Boolean | `false` | แสดงปุ่ม "ลบรูป" เมื่อมีรูป |
| `hight` | String | `'auto'` | ความสูง container (default mode) — typo เดิม คงไว้เพื่อ backward compat |
| `reset` | Boolean | `false` | toggle เพื่อล้าง file input (legacy) |

### Events

| Event | Payload | คำอธิบาย |
|---|---|---|
| `update:modelValue` | File \| null | v-model file |
| `update:previewUrl` | String \| null | v-model preview URL |
| `clear` | - | กดปุ่มลบรูป |
| `onImportFile` | File | (legacy) compatible กับโค้ดเก่า |

### Validation (compact mode + maxSizeMB หรือ accept = 'image/*')

- ไฟล์ต้องเป็นรูปภาพ → ถ้าไม่ใช่ ยิง warning "ประเภทไฟล์ไม่ถูกต้อง"
- ขนาดเกิน maxSizeMB → ยิง warning "รูปภาพขนาดใหญ่เกินไป"

ใช้ `warning()` จาก `@/services/alert/sweetAlerts.js` อัตโนมัติ

### Import

```javascript
import UploadImage from '@/components/prime-vue/UploadImage.vue'
// หรือ async:
const UploadImage = defineAsyncComponent(
  () => import('@/components/prime-vue/UploadImage.vue')
)
```

---

## DataTableWithPaging (BaseDataTable)

**กฎสำคัญ**: ทุกตารางข้อมูลต้องใช้ `DataTableWithPaging` เท่านั้น — ห้ามใช้ `<table>` HTML ธรรมดา หรือ PrimeVue `DataTable` ตรงๆ

```vue
<BaseDataTable
  :items="dataList"
  :totalRecords="total"
  :columns="columns"
  :perPage="10"
  :paginator="true"
  @page="handlePageChange"
  @sort="handleSortChange"
>
  <!-- Custom column template -->
  <template #actionTemplate="{ data }">
    <button class="btn btn-sm btn-green" @click="onView(data)">
      <i class="bi bi-eye"></i>
    </button>
  </template>

  <!-- Footer slot -->
  <template #footer>
    <div>รวม {{ total }} รายการ</div>
  </template>
</BaseDataTable>
```

### Import

```javascript
import BaseDataTable from '@/components/prime-vue/DataTableWithPaging.vue'
```

### Props หลัก

| Prop | Type | Default | คำอธิบาย |
|---|---|---|---|
| `items` | Array | `[]` | ข้อมูลแสดงในตาราง |
| `totalRecords` | Number | `0` | จำนวน record ทั้งหมด (สำหรับ pagination) |
| `columns` | Array | **required** | กำหนด columns (ดูด้านล่าง) |
| `perPage` | Number | `10` | จำนวนแถวต่อหน้า |
| `paginator` | Boolean | `true` | แสดง pagination |
| `dataKey` | String | `'id'` | unique key ของแต่ละ row |
| `showGridlines` | Boolean | `true` | แสดงเส้นตาราง |
| `scrollHeight` | String | `'calc(100vh - 360px)'` | ความสูง scroll |
| `selectionMode` | Boolean | `false` | เปิด checkbox/radio เลือก row |
| `selectionType` | String | `'multiple'` | `'single'` หรือ `'multiple'` |
| `expandable` | Boolean | `false` | เปิด row expand |
| `emptyMessage` | String | `'ไม่พบข้อมูล'` | ข้อความเมื่อไม่มีข้อมูล |
| `reorderableColumns` | Boolean | `false` | เปิดลาก drag คอลัมน์ (PrimeVue `reorderableColumns`) |
| `showColumnSettings` | Boolean | `false` | แสดงปุ่ม ⚙ เปิด panel ปักหมุดคอลัมน์ซ้าย/ขวา (+ ปุ่มรีเซ็ตเมื่อมี `columnPrefsKey`) |
| `columnPrefsKey` | String | `''` | ว่าง = พฤติกรรมเดิมทุกประการ (ไม่จำอะไร); ใส่ค่า → จำลำดับคอลัมน์ที่ลาก + การปักหมุดจาก panel ⚙ ลง `localStorage` — ดู "Column Order & Freeze Persistence" ด้านล่าง |

### Columns Definition

```javascript
columns: [
  { field: 'documentNo', header: 'เลขที่', minWidth: '120px' },
  { field: 'createDate', header: 'วันที่', minWidth: '100px', format: 'date' },
  { field: 'amount', header: 'จำนวนเงิน', minWidth: '100px', format: 'decimal2', align: 'right' },
  { field: 'status', header: 'สถานะ', minWidth: '80px', sortable: false },
  { field: 'action', header: '', minWidth: '100px', sortable: false }
]
```

| Column Option | คำอธิบาย |
|---|---|
| `field` | ชื่อ property ใน data object |
| `header` | ชื่อหัวคอลัมน์ |
| `minWidth` | ความกว้างขั้นต่ำ |
| `width` | ความกว้างคงที่ |
| `align` | `'left'`, `'center'`, `'right'` |
| `format` | `'date'`, `'datetime'`, `'decimal2'`, `'decimal3'`, `'number'`, `'currency'` |
| `sortable` | `true`/`false` (default: true) |

### Custom Column Template

ใช้ slot ชื่อ `{field}Template`:

```vue
<BaseDataTable :items="items" :columns="columns">
  <!-- slot name = field + 'Template' -->
  <template #actionTemplate="{ data }">
    <div class="btn-action-container">
      <button class="btn btn-sm btn-green" @click="onView(data)">
        <i class="bi bi-eye"></i>
      </button>
      <button class="btn btn-sm btn-red" @click="onDelete(data)">
        <i class="bi bi-trash"></i>
      </button>
    </div>
  </template>
</BaseDataTable>
```

### Events

| Event | Payload | คำอธิบาย |
|---|---|---|
| `@page` | `{ first, rows }` | เปลี่ยนหน้า |
| `@sort` | `{ first, rows, multiSortMeta }` | เปลี่ยนการ sort — `first` เป็น 0 เสมอ (ตารางกลับหน้า 1 เอง) |
| `@update:itemsSelection` | Array | เปลี่ยน selection (เมื่อ selectionMode=true) |

จอที่แบ่งหน้าจาก server ต้องส่ง `:first="skip"` — ค้นหาใหม่ (ตั้ง `skip = 0`) แล้วแถบแบ่งหน้าจึงกลับหน้า 1 ตาม

**✅ Good:**
```vue
<BaseDataTable :items="items" :columns="columns" :totalRecords="total" />
```

**❌ Bad:**
```vue
<table class="table table-bordered"><thead>...</thead></table>
<DataTable :value="items">...</DataTable>
```

### Column Order & Freeze Persistence (`columnPrefsKey`)

จำลำดับคอลัมน์ (จากลาก `reorderableColumns`) + การปักหมุด (จาก panel ⚙ `showColumnSettings`) ลง `localStorage` ต่อหน้า:

```vue
<BaseDataTable
  :items="items"
  :columns="columns"
  :totalRecords="total"
  :reorderableColumns="true"
  :showColumnSettings="true"
  columnPrefsKey="invoice-list"
/>
```

- Key เก็บ: `table-cols-${columnPrefsKey}-dk` รูปแบบ `{ order: [field...], frozen: { field: 'left'|'right'|null } }`
- โหลดตอน mount, บันทึกทุกครั้งที่ลาก/ปักหมุด, panel ⚙ มีปุ่ม "รีเซ็ตคอลัมน์" ลบ key + remount ตาราง
- helper แยกไว้ที่ `src/services/utils/column-prefs.js` (pure function, มี spec คู่กัน)
- ตัวอย่างใช้จริง: `src/views/sale/invoice/components/data-table-view.vue`

**กติกาสำคัญ**:
- ❌ ห้ามใช้ `stateStorage`/`stateKey` ของ PrimeVue เอง — มัน restore `first`/`rows` ชนกับ `useDataTablePaging` mixin (ตารางโชว์หน้า 3 แต่ข้อมูลที่ fetch จริงเป็นหน้า 1)
- index จาก event `column-reorder` ของ PrimeVue นับรวมคอลัมน์ expander/selection ที่ BaseDataTable แทรกเองด้วย ต้องหัก offset (ดู `computeReorderOffset` ใน `column-prefs.js`) ก่อน map กลับเข้า array field
- ❌ ห้ามป้อนลำดับที่ได้จาก event กลับเข้า `:columns` ระหว่าง session — PrimeVue เก็บ `d_columnOrder` ของมันเองอยู่แล้ว ป้อนกลับจะสลับซ้อนกัน (ลำดับจาก localStorage ใช้ตอน mount ครั้งเดียวเท่านั้น)

---

## เมื่อไหร่ควรสร้าง Generic Component ใหม่

สร้างเมื่อ:
- ใช้ PrimeVue component เดิมซ้ำ 2+ ครั้งพร้อม styling เหมือนกัน
- PrimeVue component ต้องการ config/styling เพิ่มเติมที่ไม่ใช่ default

ขั้นตอน:
1. สร้างไฟล์ใน `src/components/prime-vue/<ComponentName>.vue`
2. Export props ที่จำเป็น
3. อัปเดต table ใน skill นี้
