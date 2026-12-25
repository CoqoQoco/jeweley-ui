import dayjs from 'dayjs'
import 'dayjs/locale/en'
import { initPdfMake } from '@/services/utils/pdf-make'
import { formatMoney } from '@/services/utils/decimal.js'
import { computeInvoiceTotals, convertedUnitPrice, lineAmount, vatIncludedUnitEx, vatIncludedRowEx } from '@/services/utils/money.js'
import { PDF_FONT, PDF_COLORS } from '@/services/helper/pdf/shared/pdf-theme.js'
import { buildDocumentHeader } from '@/services/helper/pdf/shared/pdf-sections.js'
import { COMPANY_INFO, loadCompanyInfo } from '@/config/company-info.js'
import { removeTableColumn } from '@/services/helper/pdf/shared/pdf-cells.js'
import { formatItemStyleCode } from '@/services/utils/item-code.js'
import { createPreviewWatermark, INVOICE_WATERMARK_OPACITY } from '@/services/helper/pdf/shared/pdf-watermark.js'
import {
  classifyMaterial,
  getColumnHeaders,
  getDocMaterialMode,
  getMaterialLabel
} from '@/services/helper/sale-material-columns.js'

export class InvoicePdfBuilder {
  constructor(
    data,
    customer,
    invoiceDate,
    saleOrderData,
    currencyUnit,
    currencyRate,
    invoiceNo,
    itemsPerPage
  ) {
    this.data = data // ข้อมูลสินค้าที่เลือก
    this.customer = customer || {}
    this.saleOrderData = saleOrderData || {}
    this.invoiceDate = invoiceDate || dayjs()
    this.companyInfo = { ...COMPANY_INFO }
    this.invoiceNo = invoiceNo || this.generateInvoiceNumber()
    this.logoBase64 = null
    this.currencyUnit = currencyUnit || 'THB'
    this.currencyRate = Number(currencyRate) || 1
    this.showDecimals = saleOrderData?.showDecimals !== undefined && saleOrderData?.showDecimals !== null
      ? saleOrderData.showDecimals
      : true

    // Financial adjustments from invoice data
    this.specialDiscount = Number(saleOrderData.specialDiscount) || 0
    this.specialAddition = Number(saleOrderData.specialAddition) || 0
    this.freightAndInsurance = Number(saleOrderData.freightAndInsurance) || 0
    this.vatPercent = Number(saleOrderData.vatPercent) || Number(saleOrderData.vat) || 0

    // Legacy fields for backward compatibility
    this.freight = Number(saleOrderData.freight) || this.freightAndInsurance
    this.discount = Number(saleOrderData.discount) || 0
    this.itemsPerPage = Number(itemsPerPage) || 10
    this.showCifLabel = saleOrderData?.showCifLabel !== undefined ? saleOrderData.showCifLabel : true
    this.showSeller = saleOrderData?.showSeller !== undefined ? saleOrderData.showSeller : true
    this.hideCompanyHeader = saleOrderData?.hideCompanyHeader || false
    this.showImages = saleOrderData?.showImages !== false
    this.sellerName = saleOrderData?.sellerName || ''
    this.supportName = saleOrderData?.supportName || ''

    // vatIncluded = THB ราคารวม VAT แล้ว: แถวแสดงราคาถอด VAT ปัดครึ่งขึ้นทีละแถว + บรรทัด VAT (header vat เป็น 0 จึงตั้ง % จากตัวกลาง)
    this.vatIncluded = !!saleOrderData.vatIncluded

    // Calculate totals with new fields — ปัดเศษผ่านตัวกลาง money.js (computeInvoiceTotals)
    const totals = computeInvoiceTotals(this.data, {
      vatIncluded: this.vatIncluded,
      currencyRate: this.currencyRate,
      currencyUnit: this.currencyUnit,
      specialDiscount: this.specialDiscount,
      specialAddition: this.specialAddition,
      freight: this.freightAndInsurance,
      vatPercent: this.vatPercent
    })
    if (this.vatIncluded) this.vatPercent = totals.vatPercent
    this.subtotal = totals.subTotal
    this.specialDiscount = totals.specialDiscount
    this.specialAddition = totals.specialAddition
    this.freightAndInsurance = totals.freight
    this.totalAfterDiscountAndAddition = this.subtotal - this.specialDiscount + this.specialAddition
    this.totalBeforeVat = totals.afterSpecial
    this.vatAmount = totals.vatAmount
    this.totalAmount = totals.grandTotalRaw
    this.grandTotalRaw = totals.grandTotalRaw
    this.grandTotalRounded = totals.grandTotalRounded
    this.roundingAdjustment = totals.roundingAdjustment

    // D6: มัดจำที่หักตอนออก invoice (SO deposit) + เงินที่รับชำระเพิ่มเติมแล้ว — หักออกจากยอดสุทธิ
    // (ตามแบบ invoice-summary-builder.js) แสดงเป็นบรรทัดเดียวหลัง GRAND TOTAL เพื่อไม่ให้เกินงบความสูงหน้า
    this.deposit = Number(saleOrderData.deposit) || 0
    this.amountPaid = (Number(saleOrderData.amountPaid) || 0) + this.deposit
    this.netPayable = this.grandTotalRounded - this.amountPaid
  }

  get materialMode() {
    if (this._materialMode === undefined) this._materialMode = getDocMaterialMode(this.data)
    return this._materialMode
  }

  get columnHeaders() {
    return getColumnHeaders(this.materialMode)
  }

  // เมธอดใหม่สำหรับเตรียมข้อมูล PDF ซึ่งจะโหลดโลโก้ก่อน
  async preparePDF() {
    if (!this.logoBase64) {
      try {
        const logoPath = new URL('@/assets/duangkaew-icon.png', import.meta.url).href
        this.logoBase64 = await this.loadImageAsBase64(logoPath)
      } catch (error) {
        console.error('Failed to load logo:', error)
      }
    }

    const company = await loadCompanyInfo()
    this.companyInfo = { ...COMPANY_INFO, ...(company?.info || {}) }

    // Pre-load all product images from Azure Blob Storage
    if (this.showImages) await this.prepareImages()

    return this
  }

  // เมธอดสำหรับโหลดรูปภาพสินค้าจาก Azure Blob Storage
  async prepareImages() {
    if (!this.data || !Array.isArray(this.data)) return

    const { getAzureBlobAsBase64 } = await import('@/config/azure-storage-config.js')

    // โหลดรูปภาพทั้งหมดพร้อมกัน
    await Promise.all(
      this.data.map(async (item) => {
        if (item.imageBase64) return

        // ใช้ imageBlobPath ก่อน, ถ้าไม่มีใช้ imagePath
        const blobPath = item.imageBlobPath || item.imagePath
        if (!blobPath) return

        try {
          const base64Image = await getAzureBlobAsBase64(blobPath, 'stock')
          if (base64Image && base64Image.length > 0) {
            item.imageBase64 = base64Image
          }
        } catch (error) {
          console.error('Error loading image:', blobPath, error)
        }
      })
    )
  }

  // เมธอดสำหรับโหลดและแปลงรูปภาพเป็น base64
  async loadImageAsBase64(path) {
    try {
      const response = await fetch(path)
      const blob = await response.blob()

      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onloadend = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(blob)
      })
    } catch (error) {
      console.error('Error loading image:', error)
      return null
    }
  }

  roundToTwo(num) {
    return Math.round((num + Number.EPSILON) * 100) / 100
  }

  formatCurrency(amount) {
    return new Intl.NumberFormat('th-TH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount || 0)
  }

  getHeaderContent() {
    const rightStack = {
      stack: [
        { text: 'INVOICE', fontSize: 16, color: PDF_COLORS.darkGray, alignment: 'center', margin: [0, 8, 0, 2] },
        {
          columns: [
            { text: 'No.:', fontSize: 8, color: PDF_COLORS.darkGray, alignment: 'right', width: '35%' },
            { text: this.invoiceNo || '', fontSize: 10, bold: true, color: PDF_COLORS.primary, alignment: 'left', width: '65%', margin: [5, 0, 0, 0] }
          ]
        },
        {
          columns: [
            { text: 'Date:', fontSize: 8, color: PDF_COLORS.darkGray, alignment: 'right', width: '35%' },
            { text: dayjs(this.invoiceDate).locale('en').format('MMMM DD, YYYY'), fontSize: 10, bold: true, color: PDF_COLORS.primary, alignment: 'left', width: '65%', margin: [5, 0, 0, 0] }
          ]
        },
        {
          columns: [
            { text: 'SO#:', fontSize: 8, color: PDF_COLORS.darkGray, alignment: 'right', width: '35%' },
            { text: this.saleOrderData.soNumber || this.saleOrderData.number || '', fontSize: 10, bold: true, color: PDF_COLORS.primary, alignment: 'left', width: '65%', margin: [5, 0, 0, 0] }
          ]
        }
      ]
    }

    const customerLeft = [
      { text: `Invoice To: ${this.customer.name || ''}`, fontSize: 11, bold: true, color: PDF_COLORS.primary },
      { text: 'Address: ' + (this.customer.address || ''), fontSize: 9, color: PDF_COLORS.darkGray }
    ]
    const customerRight = [
      { text: 'TEL: ' + (this.customer.phone || ''), fontSize: 9, color: PDF_COLORS.darkGray },
      { text: 'E-mail: ' + (this.customer.email || ''), fontSize: 9, color: PDF_COLORS.darkGray }
    ]

    return buildDocumentHeader({
      logoBase64: this.logoBase64,
      company: this.companyInfo,
      rightStack,
      customerLeft,
      customerRight,
      hideCompany: this.hideCompanyHeader
    })
  }

  // แก้ไขเมธอด createPages ให้ทุกหน้ามี total และ getSummarySection
  createPages() {
    const itemsPerPage = this.itemsPerPage // ใช้ค่าจาก instance
    const pages = []
    const totalItems = this.data ? this.data.length : 0 // เพิ่มการตรวจสอบ
    const totalPages = Math.ceil(totalItems / itemsPerPage)

    if (totalPages === 0) {
      // ถ้าไม่มีข้อมูล ให้สร้างหน้าเปล่า
      pages.push(this.getEmptyPageContent())
      return pages
    }

    for (let pageNum = 0; pageNum < totalPages; pageNum++) {
      const startIdx = pageNum * itemsPerPage
      const endIdx = Math.min(startIdx + itemsPerPage, totalItems)
      const pageItems = this.data.slice(startIdx, endIdx)
      const isLastPage = pageNum === totalPages - 1

      // คำนวณ pageTotal สำหรับแต่ละหน้า (ไม่ได้ใช้ในขณะนี้ แต่เก็บไว้สำหรับอนาคต)
      // let pageTotal = 0
      // pageItems.forEach((item) => {
      //   const appraisalPrice = Number(item.appraisalPrice) || 0
      //   const discountPercent = Number(item.discountPercent) || 0
      //   const priceAfterDiscount = appraisalPrice * (1 - discountPercent / 100)
      //   const convertedPrice = priceAfterDiscount / this.currencyRate
      //   const totalConverted = convertedPrice * (item.qty || 0)
      //   pageTotal += totalConverted
      // })

      const pageContent = []

      // ใส่ส่วนหัวตารางในทุกหน้า (ถ้าไม่ใช่หน้าแรก)
      if (pageNum > 0) {
        pageContent.push(this.getHeaderContent())
      }

      // เพิ่มตารางพร้อม total
      if (isLastPage) {
        pageContent.push(this.getFinalPageTableContent(pageItems, pageNum, totalPages))
      } else {
        pageContent.push(this.getRegularPageTableContent(pageItems, pageNum))
      }

      // เพิ่ม Summary Section
      pageContent.push(...this.getSummarySection())

      // เพิ่ม pageBreak ในทุกหน้ายกเว้นหน้าสุดท้าย
      if (pageNum < totalPages - 1) {
        pageContent.push({ text: '', pageBreak: 'after' })
      }

      pages.push(...pageContent)
    }

    return pages
  }

  // สร้างตารางเปล่า (Empty Page)
  getEmptyPageContent() {
    return {
      margin: [0, 0, 0, 0],
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: this.tableWidths([15, 45, '*', '*', '*', '*', '*', 20, 62, 72]), // 10 columns
        body: this.tableBody([
          [
            this.setTableHeader('No.'),
            this.setTableHeader(''),
            this.setTableHeader('Style/Product'),
            this.setTableHeader('Description'),
            this.setTableHeader(this.columnHeaders.metal),
            this.setTableHeader(this.columnHeaders.second),
            this.setTableHeader('Gem (cts)'),
            this.setTableHeader('Qty'),
            this.setTableHeader('Price (' + this.currencyUnit + ')'),
            this.setTableHeader('Amount')
          ]
        ])
      },
      layout: {
        hLineWidth: function () {
          return 0.5
        },
        vLineWidth: function () {
          return 0
        }
      }
    }
  }

  // ตารางหน้าปกติ (ไม่ใช่หน้าสุดท้าย)
  getRegularPageTableContent(items, pageNum) {
    return {
      margin: [0, 0, 0, 0],
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: this.tableWidths([15, 43, 100, 49, 50, 58, '*', 20, 62, 72], 3), // 10 columns
        body: this.tableBody(this.buildRegularTableBody(items, pageNum))
      },
      layout: {
        hLineWidth: function () {
          return 0.5
        },
        vLineWidth: function () {
          return 0.5
        }, // border left/right
        paddingLeft: function () {
          return 2
        },
        paddingRight: function () {
          return 2
        },
        paddingTop: function () {
          return 0
        },
        paddingBottom: function () {
          return 0
        }
      }
    }
  }

  // ตารางหน้าสุดท้าย (มี total, freight, discount, grand total)
  getFinalPageTableContent(items, pageNum, totalPages) {
    return {
      margin: [0, 0, 0, 0],
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: this.tableWidths([15, 43, 100, 49, 50, 58, '*', 20, 62, 72], 3), // 10 columns
        body: this.tableBody(this.buildFinalTableBody(items, pageNum, totalPages))
      },
      layout: {
        hLineWidth: function () {
          return 0.5
        },
        vLineWidth: function () {
          return 0.5
        }, // border left/right
        paddingLeft: function () {
          return 2
        },
        paddingRight: function () {
          return 2
        },
        paddingTop: function () {
          return 0
        },
        paddingBottom: function () {
          return 0
        }
      }
    }
  }

  // ซ่อนรูปสินค้า: ตัดคอลัมน์รูป (index 1) แล้วยกความกว้างให้คอลัมน์ Description
  tableWidths(widths, descIndex) {
    if (this.showImages) return widths
    const next = [...widths]
    if (descIndex !== undefined && typeof next[descIndex] === 'number') next[descIndex] += next[1]
    next.splice(1, 1)
    return next
  }

  tableBody(body) {
    return this.showImages ? body : removeTableColumn(body, 1)
  }

  // สร้าง body ตาราง (หน้าปกติ)
  buildRegularTableBody(items, pageNum) {
    const body = []
    // Header
    body.push([
      this.setTableHeader(''),
      this.setTableHeader(''),
      this.setTableHeader('Style/Product'),
      this.setTableHeader('Description'),
      this.setTableHeader(this.columnHeaders.metal),
      this.setTableHeader(this.columnHeaders.second),
      this.setTableHeader('Gem (cts)'),
      this.setTableHeader('Qty'),
      this.setTableHeader('Price (' + this.currencyUnit + ')'),
      this.setTableHeader('Amount (' + this.currencyUnit + ')')
    ])
    
    // Content rows
    let sumGold = 0,
      sumDiamond = 0,
      sumGem = 0,
      sumQty = 0,
      sumAmount = 0
    items = items || []
    
    items.forEach((item, index) => {
      const actualIndex = pageNum * this.itemsPerPage + index

      // คำนวณราคาและจำนวน — ปัดที่ราคาต่อชิ้นก่อนเสมอผ่านตัวกลาง money.js
      const qty = Number(item.qty) || 0
      const convertedPrice = this.vatIncluded
        ? vatIncludedUnitEx(item)
        : convertedUnitPrice(item, this.currencyRate, this.currencyUnit)
      const amount = this.vatIncluded
        ? vatIncludedRowEx(item)
        : lineAmount(item, this.currencyRate, this.currencyUnit)

      sumQty += qty
      sumAmount += amount

      const totalMats = item.totalMaterials || item.materials
      if (totalMats && Array.isArray(totalMats)) {
        totalMats.forEach((m) => {
          const kind = classifyMaterial(m, this.materialMode)
          if (kind === 'metal') sumGold += Number(m.weight) || 0
          if (kind === 'second') sumDiamond += Number(m.weight) || 0
          if (kind === 'gem') sumGem += Number(m.weight) || 0
        })
      }

      body.push([
        this.setTableCell((actualIndex + 1).toString()),
        item.imageBase64 || item.imageBlobPath
          ? this.setTabImageCell(item.imageBase64, item.imageBlobPath)
          : this.setTableCell(''),
        this.setTableCell(formatItemStyleCode(item)),
        this.setTableCell(this.getDescription(item)),
        this.buildMaterialTable(item.materials, 'metal'),
        this.buildMaterialTable(item.materials, 'second'),
        this.buildMaterialTable(item.materials, 'gem'),
        this.setTableCellRight(qty ? qty.toString() : '0'),
        this.setTableCellRight(this.formatPrice(Number(convertedPrice))),
        this.setTableCellRight(this.roundNoDecimal(amount))
      ])
    })
    
    // Footer: Total weight, qty, amount
    body.push([
      { text: 'Total', style: 'summaryLabelColored', alignment: 'right', colSpan: 4 },
      { text: '', style: 'summaryLabelColored', alignment: 'right' },
      { text: '', style: 'summaryLabelColored', alignment: 'right' },
      { text: '', style: 'summaryLabelColored', alignment: 'right' },
      { text: this.formatWeight(sumGold), style: 'summaryLabelColored', alignment: 'right' },
      { text: this.formatWeight(sumDiamond, 3), style: 'summaryLabelColored', alignment: 'right' },
      { text: this.formatWeight(sumGem), style: 'summaryLabelColored', alignment: 'right' },
      { text: sumQty, style: 'summaryLabelColored', alignment: 'right' },
      { text: '', style: 'summaryLabelColored', alignment: 'right' },
      { text: this.roundNoDecimal(sumAmount), style: 'summaryLabelColored', alignment: 'right' }
    ])
    
    return body
  }

  // สร้าง body ตาราง (หน้าสุดท้าย)
  buildFinalTableBody(items, pageNum, totalPages) {
    const body = this.buildRegularTableBody(items, pageNum)

    // Grand Total row (น้ำหนักรวม + จำนวนชิ้นรวมทุกหน้า) — แสดงเฉพาะเมื่อเอกสารมีมากกว่า 1 หน้า
    if (totalPages > 1) {
      let sumGoldAll = 0,
        sumDiamondAll = 0,
        sumGemAll = 0,
        sumQtyAll = 0

      if (this.data && Array.isArray(this.data)) {
        this.data.forEach((item) => {
          sumQtyAll += Number(item.qty) || 0
          const totalMats = item.totalMaterials || item.materials
          if (totalMats && Array.isArray(totalMats)) {
            totalMats.forEach((m) => {
              const kind = classifyMaterial(m, this.materialMode)
              if (kind === 'metal') sumGoldAll += Number(m.weight) || 0
              if (kind === 'second') sumDiamondAll += Number(m.weight) || 0
              if (kind === 'gem') sumGemAll += Number(m.weight) || 0
            })
          }
        })
      }

      body.push([
        { text: 'Grand Total', style: 'grandTotalLabel', alignment: 'right', colSpan: 4 },
        {},
        {},
        {},
        { text: this.formatWeight(sumGoldAll), style: 'grandTotalLabel', alignment: 'right' },
        { text: this.formatWeight(sumDiamondAll, 3), style: 'grandTotalLabel', alignment: 'right' },
        { text: this.formatWeight(sumGemAll), style: 'grandTotalLabel', alignment: 'right' },
        { text: sumQtyAll, style: 'grandTotalLabel', alignment: 'right' },
        {},
        {}
      ])
    }

    // SUBTOTAL row (F.O.B Bangkok)
    body.push([
      {
        text: '',
        style: 'summaryLabel',
        alignment: 'right',
        colSpan: 7,
        border: [true, false, false, false]
      },
      {}, {}, {}, {}, {}, {},
      { text: 'F.O.B Bangkok', style: 'totalSummaryLabelColored', alignment: 'right', colSpan: 2 },
      {},
      {
        text: this.roundNoDecimal(this.subtotal),
        style: 'totalSummaryLabelColored',
        alignment: 'right'
      }
    ])

    // SPECIAL DISCOUNT - แสดงเฉพาะเมื่อมีค่า
    if (this.specialDiscount > 0) {
      body.push([
        {
          text: '',
          style: 'summaryLabel',
          alignment: 'right',
          colSpan: 7,
          border: [true, false, false, false]
        },
        {}, {}, {}, {}, {}, {},
        {
          text: 'SPECIAL DISCOUNT',
          style: 'totalSummaryLabelColored',
          alignment: 'right',
          colSpan: 2
        },
        {},
        {
          text: '-' + this.roundNoDecimal(this.specialDiscount),
          style: 'totalSummaryLabelColored',
          alignment: 'right',
          color: '#ff4d4d'
        }
      ])
    }

    // SPECIAL ADDITION - แสดงเฉพาะเมื่อมีค่า
    if (this.specialAddition > 0) {
      body.push([
        {
          text: '',
          style: 'summaryLabel',
          alignment: 'right',
          colSpan: 7,
          border: [true, false, false, false]
        },
        {}, {}, {}, {}, {}, {},
        {
          text: 'SPECIAL ADDITION',
          style: 'totalSummaryLabelColored',
          alignment: 'right',
          colSpan: 2
        },
        {},
        {
          text: '+' + this.roundNoDecimal(this.specialAddition),
          style: 'totalSummaryLabelColored',
          alignment: 'right',
          color: '#038387'
        }
      ])
    }

    // FREIGHT & INSURANCE - แสดงเฉพาะเมื่อมีค่า
    if (this.freightAndInsurance > 0) {
      body.push([
        {
          text: '',
          style: 'summaryLabel',
          alignment: 'right',
          colSpan: 7,
          border: [true, false, false, false]
        },
        {}, {}, {}, {}, {}, {},
        {
          text: 'FREIGHT & INSURANCE',
          style: 'totalSummaryLabelColored',
          alignment: 'right',
          colSpan: 2
        },
        {},
        {
          text: this.roundNoDecimal(this.freightAndInsurance),
          style: 'totalSummaryLabelColored',
          alignment: 'right'
        }
      ])
    }

    // VAT - แสดงเฉพาะเมื่อมีค่า
    if (this.vatPercent > 0) {
      body.push([
        {
          text: '',
          style: 'summaryLabel',
          alignment: 'right',
          colSpan: 7,
          border: [true, false, false, false]
        },
        {}, {}, {}, {}, {}, {},
        {
          text: `VAT (${this.vatPercent}%)`,
          style: 'totalSummaryLabelColored',
          alignment: 'right',
          colSpan: 2
        },
        {},
        {
          text: this.roundNoDecimal(this.vatAmount),
          style: 'totalSummaryLabelColored',
          alignment: 'right'
        }
      ])
    }

    // GRAND TOTAL (C.I.F)
    const grandTotal = this.grandTotalRounded

    body.push([
      {
        text: this.convertNumberToWords(grandTotal),
        style: 'summaryLabelColored',
        alignment: 'left',
        colSpan: 7
      },
      {}, {}, {}, {}, {}, {},
      { text: this.showCifLabel ? 'C.I.F' : '', style: 'totalSummaryLabelColored', alignment: 'right', colSpan: 2 },
      {},
      {
        text: this.roundNoDecimal(grandTotal),
        style: 'totalSummaryLabelColored',
        alignment: 'right'
      }
    ])

    // D6: หักมัดจำ/เงินที่รับชำระแล้ว — แถวเดียวหลัง GRAND TOTAL แสดงยอดคงเหลือที่ต้องชำระจริง
    // แสดงเฉพาะเมื่อมีมัดจำ/เงินที่รับชำระแล้วเท่านั้น (เหมือนแถว SPECIAL DISCOUNT ฯลฯ ด้านบน)
    if (this.amountPaid > 0) {
      const label = this.deposit > 0 && this.amountPaid > this.deposit
        ? 'LESS: DEPOSIT/PAID'
        : this.deposit > 0
          ? 'LESS: DEPOSIT'
          : 'LESS: PAID'

      body.push([
        {
          text: '',
          style: 'summaryLabel',
          alignment: 'right',
          colSpan: 7,
          border: [true, false, false, false]
        },
        {}, {}, {}, {}, {}, {},
        { text: label, style: 'totalSummaryLabelColored', alignment: 'right', colSpan: 2 },
        {},
        { text: this.roundNoDecimal(this.netPayable), style: 'totalSummaryLabelColored', alignment: 'right' }
      ])
    }

    return body
  }

  getSummarySection() {
    // Calculate net weight like sumNetWeight in quotation-view.vue
    let gold = 0
    let diamond = 0
    let gem = 0
    if (this.data && Array.isArray(this.data)) {
      this.data.forEach((item) => {
        const totalMats = item.totalMaterials || item.materials
        if (totalMats) {
          totalMats.forEach((m) => {
            const kind = classifyMaterial(m, this.materialMode)
            if (kind === 'metal') gold += Number(m.weight) || 0
            if (kind === 'second') diamond += Number(m.weight) || 0
            if (kind === 'gem') gem += Number(m.weight) || 0
          })
        }
      })
    }
    const net = (diamond + gem) / 5 + gold
     const netWeightText = `NET WEIGHT OF MERCHANDISES ${net ? net.toFixed(2) : (0).toFixed(2)} (gms.)`
    // const netWeightText = `${
    //   net ? net.toFixed(2) : (0).toFixed(2)
    // } NET WEIGHT OF MERCHANDISES (gms.)`
    const sellerText = this.showSeller && this.sellerName && String(this.sellerName).trim()
      ? `Seller: ${String(this.sellerName).trim()}`
      : ''
    const supportText = this.supportName && String(this.supportName).trim()
      ? `Support: ${String(this.supportName).trim()}`
      : ''

    return [
      {
        columns: [
          {
            stack: [
              {
                columns: [
                  { text: 'ONE PARCEL ONLY', style: 'parcelText', alignment: 'left', width: '60%' },
                  {
                    text: 'Confirm and Accept',
                    style: 'parcelText',
                    alignment: 'center',
                    width: '40%'
                  }
                ]
              },
              {
                columns: [
                  {
                    text: 'WE CERTIFY THAT THIS INVOICE TRUE AND CORRECT.',
                    style: 'certifyText',
                    alignment: 'left'
                  }
                ]
              },
              {
                columns: [
                  { text: netWeightText, width: '60%', style: 'weightText' },
                  { text: sellerText, width: '40%', style: 'parcelText', alignment: 'center' }
                ]
              },
              {
                columns: [
                  { text: '', width: '60%' },
                  { text: supportText, width: '40%', style: 'parcelText', alignment: 'center' }
                ]
              },
              {
                columns: [
                  { text: 'ORIGIN THAILAND', style: 'parcelText', alignment: 'left', width: '60%' },
                  {
                    // เว้นที่ให้เซ็นชื่อเหนือเส้น ≈ 40 pt เท่ากันทั้งสองกรณี
                    // เมื่อไม่มี Support แถวนั้นว่างแต่ยังกินความสูง ~11 pt จึงใช้ 29 ชดเชยให้รวมได้ ~40 pt เท่ากับกรณีมี Support (margin 40)
                    text: '______________________________',
                    style: 'parcelText',
                    alignment: 'center',
                    width: '40%',
                    margin: [0, supportText ? 40 : 29, 0, 0]
                  }
                ]
              },
              {
                columns: [
                  { text: '', style: 'parcelText', alignment: 'left', width: '60%' },
                  {
                    text: '(Authorized Signature and Company Stamp)',
                    style: 'parcelText',
                    fontSize: 7.5,
                    alignment: 'center',
                    width: '40%'
                  }
                ]
              }
            ],
            width: '100%'
          }
        ],
        margin: [0, 6, 0, 0],
        unbreakable: true,
        pageBreakBefore: false
      }
    ]
  }

  getDescription(item) {
    return item.description || item.productNumber || ''
  }

  buildMaterialTable(materials, type) {
    if (!materials || !Array.isArray(materials)) return ''
    const rows = materials
      .filter((m) => classifyMaterial(m, this.materialMode) === type)
      .map((m) => [
        {
          text:
            type === 'metal'
              ? getMaterialLabel(m)
              : (m.qty ? '(' + m.qty + ') ' : '') + getMaterialLabel(m),
          alignment: 'left',
          fontSize: 7,
          margin: [0, 0, 0, 0]
        },
        {
          text: (m.weight ? Number(m.weight) : 0).toFixed(type === 'second' ? 3 : 2),
          alignment: 'right',
          fontSize: 7,
          margin: [0, 0, 0, 0]
        }
      ])
    if (!rows.length) return ''
    return {
      table: {
        widths: ['*', 'auto'],
        body: rows
      },
      layout: {
        hLineWidth: function () {
          return 0
        },
        vLineWidth: function () {
          return 0
        },
        paddingLeft: function () {
          return 0
        },
        paddingRight: function () {
          return 0
        },
        paddingTop: function () {
          return 0
        },
        paddingBottom: function () {
          return 0
        }
      },
      margin: [5, 2, 0, 0]
    }
  }

  convertNumberToWords(number) {
    const prefix = this.currencyUnit ? `(${this.currencyUnit})` : ''
    const numInWords = prefix + ' ' + this.numberToWords(Math.floor(number)) + ' ONLY'
    return numInWords
  }

  numberToWords(num) {
    const units = [
      '',
      'ONE',
      'TWO',
      'THREE',
      'FOUR',
      'FIVE',
      'SIX',
      'SEVEN',
      'EIGHT',
      'NINE',
      'TEN',
      'ELEVEN',
      'TWELVE',
      'THIRTEEN',
      'FOURTEEN',
      'FIFTEEN',
      'SIXTEEN',
      'SEVENTEEN',
      'EIGHTEEN',
      'NINETEEN'
    ]
    const tens = [
      '',
      '',
      'TWENTY',
      'THIRTY',
      'FORTY',
      'FIFTY',
      'SIXTY',
      'SEVENTY',
      'EIGHTY',
      'NINETY'
    ]

    if (num === 0) return 'ZERO'

    function convertLessThanThousand(num) {
      if (num === 0) return ''
      if (num < 20) return units[num]

      const unit = num % 10
      const ten = Math.floor(num / 10) % 10
      const hundred = Math.floor(num / 100) % 10

      let result = ''
      if (hundred > 0) {
        result += units[hundred] + ' HUNDRED'
        if (ten > 0 || unit > 0) result += ' '
      }

      if (ten > 1) {
        result += tens[ten]
        if (unit > 0) result += '-' + units[unit]
      } else {
        result += units[ten * 10 + unit]
      }

      return result
    }

    let words = ''
    const billion = Math.floor(num / 1000000000)
    const million = Math.floor((num % 1000000000) / 1000000)
    const thousand = Math.floor((num % 1000000) / 1000)
    const remainder = num % 1000

    if (billion > 0) {
      words += convertLessThanThousand(billion) + ' BILLION'
      if (million > 0 || thousand > 0 || remainder > 0) words += ' '
    }

    if (million > 0) {
      words += convertLessThanThousand(million) + ' MILLION'
      if (thousand > 0 || remainder > 0) words += ' '
    }

    if (thousand > 0) {
      words += convertLessThanThousand(thousand) + ' THOUSAND'
      if (remainder > 0) words += ' '
    }

    if (remainder > 0) {
      words += convertLessThanThousand(remainder)
    }

    return words
  }

  setTableHeader(text) {
    return {
      text: text,
      bold: true,
      fontSize: 7.5,
      alignment: 'center',
      fillColor: '#8B0000',
      color: 'white',
      margin: [2, 5, 2, 5]
    }
  }

  setTableCell(text) {
    return {
      text: text || '',
      fontSize: 8,
      margin: [2, 3, 2, 3]
    }
  }

  /**
   * สร้าง image cell สำหรับตาราง PDF
   * รองรับทั้ง base64 (legacy) และ blobPath (ใหม่)
   * @param {string} imageBase64 - Base64 string (deprecated)
   * @param {string} imageBlobPath - Azure Blob path
   * @returns {object} - pdfmake table cell object
   */
  setTabImageCell(imageBase64, imageBlobPath = null) {
    // ถ้าไม่มีทั้ง base64 และ blobPath ให้ return empty cell
    if (!imageBase64 && !imageBlobPath) {
      return {
        text: '',
        alignment: 'center'
      }
    }

    // กรณีที่ 1: มี base64 (legacy support)
    if (imageBase64) {
      const imageData = imageBase64.startsWith('data:image')
        ? imageBase64
        : `data:image/png;base64,${imageBase64}`

      return {
        image: imageData,
        width: 38,
        height: 38,
        alignment: 'center',
        margin: [2, 3, 2, 3]
      }
    }

    // กรณีที่ 2: มี blobPath ให้ return empty cell
    // (ต้อง pre-load เป็น Base64 ก่อนสร้าง PDF แล้ว)
    if (imageBlobPath) {
      return {
        text: 'No Image',
        fontSize: 8,
        color: '#999999',
        alignment: 'center',
        margin: [2, 5, 2, 5]
      }
    }
  }

  setTableCellRight(text) {
    return {
      text: text || '',
      fontSize: 8,
      alignment: 'right',
      margin: [2, 3, 2, 3]
    }
  }

  formatPrice(price) {
    if (typeof price !== 'number' || isNaN(price)) return '0.00'
    return formatMoney(price, { showDecimals: this.showDecimals, locale: 'th-TH' })
  }

  roundNoDecimal(num) {
    if (typeof num !== 'number' || isNaN(num)) return '0.00'
    return formatMoney(num, { showDecimals: this.showDecimals, locale: 'th-TH' })
  }

  // น้ำหนักรวม — บังคับตามจำนวนตำแหน่งที่ระบุเสมอ (ทอง/พลอย 2, เพชร 3) ไม่ขึ้นกับ showDecimals
  formatWeight(num, decimals = 2) {
    const value = Number(num)
    if (isNaN(value)) return (0).toFixed(decimals)
    return value.toLocaleString('th-TH', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  }

  getDocDefinition() {
    return {
      pageSize: 'A4',
      pageMargins: [10, 10, 10, 30],
      content: [this.getHeaderContent(), ...this.createPages()],
      footer: function (currentPage, pageCount) {
        return {
          text: currentPage.toString() + ' / ' + pageCount,
          alignment: 'center',
          margin: [0, 8, 0, 0]
        }
      },
      defaultStyle: {
        font: PDF_FONT,
        fontSize: 13
      },
      styles: {
        headerCompanyName: {
          fontSize: 14,
          bold: true,
          margin: [0, 0, 0, 2]
        },
        companyName: {
          fontSize: 16,
          bold: true,
          color: '#8B0000',
          margin: [0, 0, 0, 0]
        },
        companyInfo: {
          fontSize: 10,
          bold: true,
          margin: [0, 0, 0, 0]
        },
        invoiceTitle: {
          fontSize: 22,
          bold: true,
          alignment: 'center',
          margin: [0, 8, 0, 8]
        },
        summaryLabel: {
          fontSize: 12,
          bold: true
        },
        grandTotalLabel: {
          fontSize: 7.5,
          bold: true
        },
        summaryLabelColored: {
          fontSize: 7.5,
          bold: true,
          color: 'white',
          fillColor: '#8B0000'
        },
        totalSummaryLabelColored: {
          fontSize: 7.5,
          bold: true,
          color: '#8B0000',
          fillColor: '#e0e0e0'
        },
        parcelText: {
          fontSize: 9
        },
        certifyText: {
          fontSize: 9
        },
        weightText: {
          fontSize: 9
        },
        madeInText: {
          fontSize: 9
        }
      }
    }
  }

  generateInvoiceNumber() {
    const date = dayjs()
    const timestamp = date.format('YYMMDDHHmmss')
    return `INV-${timestamp}`
  }

  async generatePDF({ preview = false } = {}) {
    try {
      await this.preparePDF()
      const pdfMake = initPdfMake()
      const docDefinition = this.getDocDefinition()
      if (preview) docDefinition.watermark = createPreviewWatermark({ opacity: INVOICE_WATERMARK_OPACITY })
      return pdfMake.createPdf(docDefinition)
    } catch (error) {
      console.error('Error generating PDF:', error)
      throw error
    }
  }

  async downloadPDF() {
    try {
      const pdf = await this.generatePDF()
      const invoiceFileName = `Invoice_${this.invoiceNo}_${dayjs().format('YYYYMMDD')}.pdf`
      pdf.download(invoiceFileName)
    } catch (error) {
      console.error('Error downloading PDF:', error)
      throw error
    }
  }

  async openPDF({ preview = false } = {}) {
    try {
      const pdf = await this.generatePDF({ preview })
      pdf.open()
    } catch (error) {
      console.error('Error opening PDF:', error)
      throw error
    }
  }

  async getPreviewUrl() {
    const pdf = await this.generatePDF({ preview: true })
    return new Promise((resolve) => {
      pdf.getBlob((blob) => resolve(URL.createObjectURL(blob)))
    })
  }
}