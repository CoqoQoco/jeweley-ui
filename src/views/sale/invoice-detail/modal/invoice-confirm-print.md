# Invoice Confirm Print Modal

## จุดประสงค์
Modal สำหรับยืนยันและแก้ไขข้อมูลก่อนพิมพ์เอกสาร Invoice โดยข้อมูลที่แก้ไขจะมีผลเฉพาะกับเอกสารที่พิมพ์เท่านั้น ไม่มีผลกับข้อมูลต้นฉบับในระบบ

## ไฟล์ที่เกี่ยวข้อง
- **Component**: `invoice-confirm-print-modal.vue`
- **Parent View**: `index-view.vue`
- **Reference**: `invoice-version-modal.vue` (โครงสร้างคล้ายคลึง)

## คุณสมบัติหลัก

### 1. แก้ไขข้อมูลเอกสาร
- **Invoice Number**: สามารถแก้ไขได้ (default: ค่าเดิมจากระบบ)
- **Invoice Date**: สามารถเปลี่ยนแปลงได้ (default: ค่าเดิมจากระบบ) 
    ## date ต้องใช้ prime-vue date picker ครับ 

### 2. แสดงค่าต้นฉบับ
- แสดงค่าเดิมของ Invoice Number และ Invoice Date เป็น hint ใต้ช่อง input
- ใช้สีเทาและขนาดตัวอักษรเล็กกว่า

### 3. การแจ้งเตือน
- มีข้อความแจ้งเตือนชัดเจนว่าการเปลี่ยนแปลงไม่มีผลกับข้อมูลต้นทาง
- ใช้ไอคอน info และสีฟ้าสำหรับข้อความแจ้งเตือน

### 4. Validation
- ตรวจสอบ Invoice Number ต้องไม่เป็นค่าว่าง
- ตรวจสอบ Invoice Date ต้องมีการเลือกวันที่

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| isShowModal | Boolean | false | สถานะการแสดง/ซ่อน modal |
| invoiceData | Object | {} | ข้อมูล invoice ต้นฉบับ |

## Events

| Event | Payload | Description |
|-------|---------|-------------|
| close-modal | - | ปิด modal |
| confirm-print | Object | ยืนยันการพิมพ์พร้อมข้อมูลที่แก้ไข |

### การปิด drawer หลังกดพิมพ์

- กระดาษ `a4` (ไม่ใช่ `draftMode`): modal ส่ง `confirm-print` อย่างเดียว ไม่ปิดเอง — parent (`index-view.vue` `printA4Invoice`) บันทึกประวัติ (`Invoice/PrintLog/Create`, `skipError`) ให้สำเร็จก่อน แล้วสร้าง PDF แล้วจึงปิด drawer
  - บันทึกประวัติล้ม (4xx แสดงข้อความจาก API · network/5xx แสดง `view.sale.invoiceDetail.error.printLogFailed`) → ไม่ออกใบ drawer และข้อมูลที่กรอกยังอยู่
  - แสดง loading กลางตั้งแต่บันทึกประวัติจนสร้าง PDF เสร็จ
  - บันทึกประวัติสำเร็จแต่สร้าง PDF ล้ม → แสดง `view.sale.invoiceDetail.error.pdfFailedAfterLog` (บอกว่าบันทึกประวัติแล้ว กดพิมพ์ใหม่ได้) drawer ยังเปิด และโหลดรายการประวัติการพิมพ์ใหม่ผ่าน prop `historyVersion` (ไม่ prefill ซ้ำ ค่าที่กรอกไว้คงเดิม)
  - กดซ้ำระหว่างรอไม่บันทึกซ้ำ (`isPrintingA4`)
  - ปุ่มดาวน์โหลดในหน้าตัวอย่าง A4 ปิดตัวอย่างเฉพาะเมื่อออกใบสำเร็จ
- กระดาษอื่น และ `draftMode`: ส่ง `confirm-print` แล้วปิดทันทีเหมือนเดิม

### ลายน้ำ "ตัวอย่าง"

PDF ที่ไม่ผ่านการบันทึกประวัติมีลายน้ำ: ตัวอย่าง A4 (standard + summary), PDF เวอร์ชัน (เปิดจากรายการเวอร์ชันและจาก version modal), และ "ดาวน์โหลด A4 เพื่อตรวจ" ของกระดาษต่อเนื่อง — ไฟล์ที่ดาวน์โหลดจากการพิมพ์จริงไม่มีลายน้ำ

## ข้อมูลที่ส่งกลับ (confirm-print event)

```javascript
{
  ...invoiceData,           // ข้อมูล invoice ทั้งหมด
  invoiceNumber: String,    // Invoice Number ที่แก้ไข
  invoiceDate: String       // Invoice Date ที่แก้ไข (format: YYYY-MM-DD)
}
```

## การใช้งาน

### 1. Import Component
```vue
<script>
import InvoiceConfirmPrintModal from './modal/invoice-confirm-print-modal.vue'

export default {
  components: {
    InvoiceConfirmPrintModal
  }
}
</script>
```

### 2. เพิ่ม Template
```vue
<template>
  <InvoiceConfirmPrintModal
    :isShowModal="showConfirmPrintModal"
    :invoiceData="currentInvoice"
    @close-modal="showConfirmPrintModal = false"
    @confirm-print="handleConfirmPrint"
  />
</template>
```

### 3. ตัวอย่าง Handler
```javascript
methods: {
  handleConfirmPrint(printData) {
    // printData จะมีข้อมูล invoice ทั้งหมด + ค่าที่แก้ไข
    console.log('Invoice Number:', printData.invoiceNumber)
    console.log('Invoice Date:', printData.invoiceDate)

    // ส่งข้อมูลไปพิมพ์เอกสาร
    this.printInvoice(printData)
  }
}
```

## โครงสร้าง UI

```
┌─────────────────────────────────────────┐
│ [Printer Icon] ยืนยันการพิมพ์เอกสาร     │ ← Header (title-text-lg-bg)
├─────────────────────────────────────────┤
│ [File Icon] ข้อมูลเอกสาร                │ ← Section Title
│ ┌─────────────────────────────────────┐ │
│ │ [#] Invoice Number                  │ │
│ │ [Input: เลขที่ใบแจ้งหนี้]            │ │ ← Editable Input
│ │ ค่าเดิม: INV-2024-001               │ │ ← Original Value Hint
│ │                                     │ │
│ │ [Calendar] Invoice Date             │ │
│ │ [Date Picker]                       │ │ ← Editable Date Input
│ │ ค่าเดิม: 15/01/2025                │ │ ← Original Value Hint
│ └─────────────────────────────────────┘ │
├─────────────────────────────────────────┤
│ [Info Icon] การเปลี่ยนแปลงข้อมูลนี้    │ ← Info Section
│ จะมีผลเฉพาะกับเอกสารที่พิมพ์เท่านั้น  │
│ ข้อมูลต้นฉบับในระบบจะไม่มีการเปลี่ยนแปลง│
├─────────────────────────────────────────┤
│             [พิมพ์เอกสาร] [ยกเลิก]     │ ← Action Buttons
└─────────────────────────────────────────┘
```

## SCSS Classes ที่ใช้

### จาก standard-form.scss
- `.filter-container` - กรอบสำหรับฟอร์ม
- `.filter-container-search` - กรอบสำหรับข้อมูล info
- `.title-text-lg-bg` - หัวข้อใหญ่พื้นหลังแดง
- `.btn-submit-container` - Container สำหรับปุ่ม

### Custom Classes
- `.form-label` - Label ของ input fields
- `.form-control` - Input และ date picker
- `.form-text.text-muted` - ข้อความ hint ค่าเดิม

## Dependencies

### Components
- `ModalView.vue` - Base modal component

### Libraries
- `dayjs` - สำหรับจัดการวันที่

### Services
- `sweetAlerts.js` - สำหรับแสดงข้อความ warning

## Validation Rules

1. **Invoice Number**
   - ต้องไม่เป็นค่าว่าง
   - จะ trim() ช่องว่างด้านหน้า-หลังอัตโนมัติ

2. **Invoice Date**
   - ต้องเลือกวันที่
   - Format: YYYY-MM-DD (HTML5 date input)

## หมายเหตุสำหรับการพัฒนาต่อ

### การปรับแต่งที่อาจต้องการ
1. เพิ่ม field อื่นๆ เช่น Customer Name, Due Date
2. เพิ่มตัวเลือก template การพิมพ์
3. เพิ่ม preview ก่อนพิมพ์
4. เพิ่มประวัติการพิมพ์ครั้งก่อน

### เชื่อมต่อกับระบบพิมพ์
- ใน parent component ควรรับ `confirm-print` event
- นำข้อมูลที่ได้ส่งไปยัง PDF generation service
- ข้อมูลที่แก้ไขจะถูก override ในเอกสารที่พิมพ์เท่านั้น

### การ Extend ในอนาคต
```javascript
// ตัวอย่างการเพิ่ม field เพิ่มเติม
data() {
  return {
    printData: {
      invoiceNumber: '',
      invoiceDate: '',
      customerName: '',      // ← เพิ่ม field ใหม่
      paymentTerms: '',      // ← เพิ่ม field ใหม่
      // ...
    }
  }
}
```

---

## กระดาษต่อเนื่อง — Preview (bill / vat-bridge / vat-bridge-v2)

ปุ่ม "ดูตัวอย่าง" แสดงทุก `paperSize` แล้ว (เดิมมีเฉพาะ `a4`) โดย `paperSize` ที่เป็น `bill`, `vat-bridge` หรือ `vat-bridge-v2` จะไม่เปิด `InvoicePdfPreviewModal` (pdfmake) แต่เปิด `continuous-print-preview-panel.vue` แทน ซึ่ง render ผลลัพธ์ที่จะพิมพ์จริงผ่าน GDI bridge ด้วย `print-model-preview.vue` (คำนวณตำแหน่ง x/y/fontSize จากนิ้ว → px ตาม contract เดียวกับ `GdiGenericPrinter.cs`)

โมเดลที่ใช้ preview ถูกสร้างผ่าน `buildContinuousPrintModel()` (`src/services/helper/print/continuous-print-payload.js`) — ฟังก์ชันเดียวกับที่ `handleConfirmPrint` ใน `index-view.vue` เรียกตอนพิมพ์จริง จึงรับประกันว่า preview ตรงกับผลพิมพ์จริงเสมอ

### Prop ใหม่: isPreviewOpen

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| isPreviewOpen | Boolean | false | true เมื่อ preview panel (A4 หรือ continuous) กำลังเปิดอยู่ |

เมื่อ `isPreviewOpen = true` modal จะ watch field ที่กระทบ layout กระดาษต่อเนื่อง (`paperSize`, `continuousOffset.x/.y`, `billOffset.x/.y`, `billElementFlags`, `printData.showDecimals`, `selectedPrinter`, `printData.invoiceNumber`, `printData.invoiceDate`) แบบ debounce 250ms แล้ว re-emit `preview-print` อัตโนมัติ — ทำให้ปรับ offset/flag แล้วเห็นผลใน preview ทันทีโดยไม่ต้องกดปุ่ม "ดูตัวอย่าง" ซ้ำ เมื่อ `isPreviewOpen = false` จะไม่ re-emit

เมื่อสลับ `paperSize` ขณะ preview เปิดอยู่ index-view.vue จะสลับ panel ให้ตรงกับกระดาษที่เลือกอัตโนมัติ (ต่อเนื่อง ↔ A4) โดยปิด panel เดิมก่อนเปิดอันใหม่เสมอ ไม่มีทางเปิดซ้อนกันสองอัน

### ดาวน์โหลด A4 เพื่อตรวจ

footer ของ `continuous-print-preview-panel.vue` มีปุ่ม "ดาวน์โหลด A4 เพื่อตรวจ" (prop `fileBaseName` = เลขที่ใบแจ้งหนี้) ซึ่งแปลง model เดียวกับที่ preview แสดง เป็น PDF A4 แนวตั้งผ่าน `src/services/helper/pdf/continuous-a4/print-model-a4-pdf.js` + หมายเหตุ "ฉบับตรวจ ไม่ใช่เอกสารจริง" หนึ่งหน้า model = หนึ่งหน้า A4 — **ใช้อ่านตรวจเนื้อหา ตำแหน่งบนกระดาษจริงให้ดูจากจอตัวอย่าง** (ไฟล์นี้ขยายตามกรอบเนื้อหาและขยายตัวอักษรให้รายการได้ราว 9pt ขึ้นไป จึงไม่ตรงสัดส่วนกระดาษ) ข้อความที่จะชนกันหรือล้นหน้าจะถูกย่อเฉพาะช่อง/คอลัมน์ ชื่อสินค้ายาวเกินคอลัมน์ย่อหรือแบ่งสองบรรทัดเฉพาะเซลล์นั้น · ข้อความอื่นที่ยาวมากจะตัดบรรทัดไปอยู่ใต้เนื้อหา · ขนาดต่ำสุด 6pt · ไม่ส่งไป bridge และไม่สร้าง print log


### ใบกำกับภาษีกระดาษต่อเนื่อง (vat-bridge / vat-bridge-v2)

- `vat-bridge` = ฟอร์มเดิม (layout key `vat`) · `vat-bridge-v2` = ฟอร์มใหม่ (layout key `vat-v2`, มีช่องจำนวนรวม) — config อยู่ที่ `src/services/helper/print/tax-paper.js`, พิกัด default ที่ `vat-layout-defaults.js`
- ทั้งสองแบบพิมพ์ผ่าน bridge generic print (`POST /print`) ด้วยโมเดลจาก `buildContinuousPrintModel()` ไม่ผ่าน PDF
- ช่อง `% VAT (ใบกำกับภาษี)` (`taxVatPercent`) default จาก `defaultTaxVatPercent()`: ใช้ `vatPercent` ที่บันทึกในใบถ้าไม่ใช่ 0 · ใบวัตถุดิบ (MATERIAL) ล็อก % ตามใบ · นอกนั้นสกุล THB = 7, สกุลอื่น (เช่น US$) = 0 · ค่าถูก clamp ให้อยู่ 0-100 ตอนสร้างโมเดล
- ช่อง `วิธีคิด VAT` (`taxVatMode`, ค่าส่งเข้า `buildVatPrintModel` เป็น `vatMode`) มี 2 แบบ: `include` = ราคาในใบรวม VAT แล้ว ระบบถอด VAT (หารด้วย 1 + %/100) จากราคาต่อหน่วยหลังส่วนลด แล้วบวก VAT ท้ายบิล (ส่วนลดพิเศษ/ส่วนเพิ่ม/ค่าขนส่งถอด VAT ด้วย) · `exclude` = ราคายังไม่รวม VAT บวก VAT ท้ายบิล (พฤติกรรมเดิม) — default จาก `defaultTaxVatMode()`: ใบที่ `vatIncluded` (THB ราคารวม VAT แล้ว) → `include` · ใบเก่าที่ยังไม่มี flag แต่ THB และ `vatPercent` = 0 → `include` · นอกนั้น → `exclude` · ใบวัตถุดิบ (MATERIAL) ล็อก `exclude` · `include` แต่ % VAT = 0 คิดเหมือน `exclude`
- ใบ `vatIncluded` (โหมด `include`, VAT 7%): ถอด VAT ทีละแถว ปัดครึ่งขึ้น 2 ตำแหน่ง (`round2`) แล้วรวม — ตัวเลขแถว/ยอดรวม/VAT/รวมทั้งสิ้นตรงกับใบแจ้งหนี้ทุกช่อง (รวมส่วนลดพิเศษ/ส่วนเพิ่ม/ค่าขนส่งที่รวม VAT แล้ว) · TK202611280005
- ใบอื่น: กติกาปัดทศนิยมของใบกำกับภาษีเป็นการตัดสินใจของร้าน (TK202611250002) ไม่ใช่ dev: ปัดจากยอดเต็มครั้งเดียว ยอดอาจต่างจากใบส่งของ 1 สตางค์ ห้ามแก้จนกว่าร้านสั่ง
- ยอดท้ายใบ: ปัด subtotal ก่อน แล้ว VAT = ปัด(subtotal x % / 100) แล้ว รวม = subtotal + VAT; ปิดทศนิยม (`showDecimals=false`) จะปัดเป็นจำนวนเต็มทุกขั้นเพื่อให้ตัวเลขที่พิมพ์บวกกันลงตัว และข้อความบาทอ่านจากยอดรวมนั้น
