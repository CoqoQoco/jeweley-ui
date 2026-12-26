import dayjs from 'dayjs'
import 'dayjs/locale/en'
import { initPdfMake } from '@/services/utils/pdf-make'
import { computeInvoiceTotals, computeInvoicePricing } from '@/services/utils/money.js'
import { formatItemStyleCode } from '@/services/utils/item-code.js'
import { createPreviewWatermark, INVOICE_WATERMARK_OPACITY } from '@/services/helper/pdf/shared/pdf-watermark.js'
import { COMPANY_INFO, COMPANY_TAX_ID, COMPANY_BANK, loadCompanyInfo } from '@/config/company-info.js'
import { PDF_COLORS, PDF_STYLES, PDF_FONT } from '../shared/pdf-theme.js'
import { formatPrice, formatQtyText } from '../shared/pdf-format.js'
import { loadCompanyLogo, prepareItemImages } from '../shared/pdf-images.js'
import {
  setTableCell,
  setTableCellRight,
  setImageCell,
  buildMaterialTable,
  removeTableColumn
} from '../shared/pdf-cells.js'
import { paginate } from '../shared/pdf-sections.js'
import { getColumnHeaders, getDocMaterialMode } from '@/services/helper/sale-material-columns.js'
import {
  buildSeekHeader,
  buildStatusBand,
  buildSeekSummary,
  buildPaymentOptions,
  buildRemarks,
  buildSeekSignature
} from '../shared/pdf-seek-sections.js'

export class InvoiceSummaryPdfBuilder {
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
    this.data = data
    this.customer = customer || {}
    this.saleOrderData = saleOrderData || {}
    this.invoiceDate = invoiceDate || dayjs()
    this.invoiceNo = invoiceNo || this._generateInvoiceNumber()
    this.logoBase64 = null
    this.company = null
    this.currencyUnit = currencyUnit || 'THB'
    this.currencyRate = Number(currencyRate) || 1

    // Financial adjustments from sale order data
    this.specialDiscount = Number(saleOrderData.specialDiscount) || 0
    this.specialAddition = Number(saleOrderData.specialAddition) || 0
    this.freightAndInsurance = Number(saleOrderData.freightAndInsurance) || 0
    this.vatPercent = Number(saleOrderData.vatPercent) || Number(saleOrderData.vat) || 0

    this.freight = Number(saleOrderData.freight) || this.freightAndInsurance
    this.discount = Number(saleOrderData.discount) || 0
    this.itemsPerPage = Number(itemsPerPage) || 10
    this.showCifLabel = saleOrderData?.showCifLabel !== undefined ? saleOrderData.showCifLabel : true
    this.showImages = saleOrderData?.showImages !== false

    // vatIncluded = THB ราคารวม VAT แล้ว: แถวแสดงราคาถอด VAT ปัดครึ่งขึ้นทีละแถว (header vat เป็น 0 จึงตั้ง % จากตัวกลาง)
    this.vatIncluded = !!saleOrderData.vatIncluded

    // Compute financial totals — ปัดเศษผ่านตัวกลาง money.js (computeInvoiceTotals)
    const header = {
      vatIncluded: this.vatIncluded,
      currencyRate: this.currencyRate,
      currencyUnit: this.currencyUnit,
      specialDiscount: this.specialDiscount,
      specialAddition: this.specialAddition,
      freight: this.freightAndInsurance,
      vatPercent: this.vatPercent
    }
    // ยอดในระบบ ใช้คิดยอดคงเหลือเมื่อมีการชำระแล้ว
    const systemTotal = computeInvoiceTotals(this.data, header).grandTotalRounded
    this.pricing = computeInvoicePricing(this.data, header, saleOrderData.a4PriceOptions)
    const totals = this.pricing.totals
    this.vatPercent = totals.vatPercent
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

    // Seek-specific fields
    this.deposit = Number(saleOrderData.deposit) || 0
    this.amountPaid = (Number(saleOrderData.amountPaid) || 0) + this.deposit
    // ยังไม่มีการชำระ: ใบต้องมียอดเดียวตามโหมดที่พิมพ์ · มีการชำระแล้ว: ยอดคงเหลือยึดยอดในระบบ
    this.thisInvoice = this.amountPaid > 0 ? systemTotal : this.grandTotalRounded
    this.netPayable = this.thisInvoice - this.amountPaid
    this.createDate = saleOrderData.createDate || null
    this.paymentDay = Number(saleOrderData.paymentDay) || 0
    this.remark = saleOrderData.remark || ''
  }

  async preparePDF() {
    this.logoBase64 = await loadCompanyLogo()
    this.company = await loadCompanyInfo()
    if (this.showImages) await prepareItemImages(this.data)
  }

  _fmt(num) {
    if (typeof num !== 'number' || isNaN(num)) return '0.00'
    return num.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  _money(n) {
    return this._fmt(n) + ' ' + this.currencyUnit
  }

  _dueDateText() {
    if (this.createDate && this.paymentDay > 0) {
      return dayjs(this.createDate).add(this.paymentDay, 'day').locale('en').format('MMM DD, YYYY')
    }
    return '-'
  }

  /**
   * Light, clean items table (no colored header, no financial rows).
   * Only renders header row + item rows.
   */
  getItemsTableContent(pageItems, pageNum) {
    const body = []
    const mode = getDocMaterialMode(this.data)
    const headers = getColumnHeaders(mode)

    // Header row — light style, no fill color
    body.push([
      { text: '', bold: true, fontSize: 7, color: PDF_COLORS.darkGray, alignment: 'center', margin: [2, 4, 2, 4] },
      { text: '', bold: true, fontSize: 7, color: PDF_COLORS.darkGray, alignment: 'center', margin: [2, 4, 2, 4] },
      { text: 'Style/Product', bold: true, fontSize: 7, color: PDF_COLORS.darkGray, alignment: 'center', margin: [2, 4, 2, 4] },
      { text: 'Description', bold: true, fontSize: 7, color: PDF_COLORS.darkGray, alignment: 'center', margin: [2, 4, 2, 4] },
      { text: headers.metal, bold: true, fontSize: 7, color: PDF_COLORS.darkGray, alignment: 'center', margin: [2, 4, 2, 4] },
      { text: headers.second, bold: true, fontSize: 7, color: PDF_COLORS.darkGray, alignment: 'center', margin: [2, 4, 2, 4] },
      { text: 'Gem (cts)', bold: true, fontSize: 7, color: PDF_COLORS.darkGray, alignment: 'center', margin: [2, 4, 2, 4] },
      { text: 'Qty', bold: true, fontSize: 7, color: PDF_COLORS.darkGray, alignment: 'center', margin: [2, 4, 2, 4] },
      { text: 'Price (' + this.currencyUnit + ')', bold: true, fontSize: 7, color: PDF_COLORS.darkGray, alignment: 'center', margin: [2, 4, 2, 4] },
      { text: 'Amount (' + this.currencyUnit + ')', bold: true, fontSize: 7, color: PDF_COLORS.darkGray, alignment: 'center', margin: [2, 4, 2, 4] }
    ])

    // Data rows
    const safeItems = pageItems || []

    safeItems.forEach((item, index) => {
      const actualIndex = pageNum * this.itemsPerPage + index

      // ปัดที่ราคาต่อชิ้นก่อนเสมอผ่านตัวกลาง money.js
      const qty = Number(item.qty) || 0
      const convertedPrice = this.pricing.unit(item)
      const amount = this.pricing.row(item)

      body.push([
        setTableCell((actualIndex + 1).toString()),
        (item.imageBase64 || item.imageBlobPath)
          ? setImageCell(item.imageBase64, item.imageBlobPath)
          : setTableCell(''),
        setTableCell(formatItemStyleCode(item)),
        setTableCell(item.description || item.productNumber || ''),
        buildMaterialTable(item.materials, 'metal', mode),
        buildMaterialTable(item.materials, 'second', mode),
        buildMaterialTable(item.materials, 'gem', mode),
        setTableCellRight(formatQtyText(qty)),
        setTableCellRight(formatPrice(Number(convertedPrice))),
        setTableCellRight(this._fmt(amount))
      ])
    })

    return {
      margin: [0, 0, 0, 0],
      table: {
        headerRows: 1,
        widths: this.showImages ? [15, 45, 70, 70, 35, 45, '*', 20, 55, 50] : [15, 70, 115, 35, 45, '*', 20, 55, 50],
        body: this.showImages ? body : removeTableColumn(body, 1)
      },
      layout: {
        hLineWidth: (i, node) =>
          i === 0 || i === 1 || i === node.table.body.length ? 0.8 : 0.4,
        vLineWidth: () => 0,
        hLineColor: (i, node) =>
          i === 0 || i === 1 || i === node.table.body.length
            ? PDF_COLORS.primary
            : PDF_COLORS.lightGray,
        paddingTop: () => 2,
        paddingBottom: () => 2
      }
    }
  }

  getDocDefinition() {
    const self = this

    // Build a FRESH signature object per call — pdfmake mutates nodes during layout.
    const makeSignature = () => buildSeekSignature({
      companyName: self.company?.info?.name || COMPANY_INFO.name,
      companyTaxId: self.company?.taxId || COMPANY_TAX_ID,
      companyAddress: self.company?.info?.address || COMPANY_INFO.address,
      companyPhone: self.company?.info?.phone || COMPANY_INFO.phone
    })

    // Build a FRESH header object per page — pdfmake mutates content nodes during
    // layout, so reusing one reference across pages renders later pages incompletely.
    const makeHeader = () => buildSeekHeader({
      logoBase64: self.logoBase64,
      companyName: self.company?.info?.name || COMPANY_INFO.name,
      companyTaxId: self.company?.taxId || COMPANY_TAX_ID,
      title: 'INVOICE',
      meta: [
        { label: 'Date of Issue:', value: dayjs(self.invoiceDate).locale('en').format('MMM DD, YYYY') },
        { label: 'Invoice No.:', value: self.invoiceNo },
        {
          label: self.saleOrderData.refLabel || 'SO No.:',
          value: self.saleOrderData.refNumber || self.saleOrderData.soNumber || self.saleOrderData.number || ''
        }
      ],
      billTo: {
        name: self.customer.name || '',
        address: self.customer.address || '',
        taxId: self.customer.taxId || ''
      }
    })

    const summaryRows = []
    summaryRows.push({ label: 'Sub Total', value: self._fmt(self.subtotal) })
    if (self.specialDiscount > 0) {
      summaryRows.push({ label: 'Special Discount', value: '-' + self._fmt(self.specialDiscount), color: PDF_COLORS.red })
    }
    if (self.specialAddition > 0) {
      summaryRows.push({ label: 'Special Addition', value: '+' + self._fmt(self.specialAddition), color: PDF_COLORS.green })
    }
    if (self.freightAndInsurance > 0) {
      summaryRows.push({ label: 'Freight & Insurance', value: self._fmt(self.freightAndInsurance) })
    }
    if (self.vatPercent > 0) {
      summaryRows.push({ label: 'VAT (' + self.vatPercent + '%)', value: self._fmt(self.vatAmount) })
    }
    summaryRows.push({ label: 'Invoice Total', value: self._fmt(self.grandTotalRounded) })
    summaryRows.push({ label: 'Amount Paid', value: self._fmt(self.amountPaid) })

    return {
      pageSize: 'A4',
      pageMargins: [10, 18, 20, 95],
      defaultStyle: { font: PDF_FONT, fontSize: 11 },
      styles: PDF_STYLES,
      footer: function (currentPage, pageCount) {
        const pageText = { text: 'Page ' + currentPage + ' of ' + pageCount, alignment: 'center', fontSize: 7, margin: [0, 6, 0, 0] }
        if (currentPage === pageCount) {
          return { margin: [10, 0, 20, 0], stack: [makeSignature(), pageText] }
        }
        return pageText
      },
      content: paginate(
        self.data,
        self.itemsPerPage,
        (pageItems, pageNum, isLastPage) => {
          const blocks = []

          // Header repeats on every page (fresh object each time)
          blocks.push(makeHeader())

          // Status band on first page only
          if (pageNum === 0) {
            blocks.push(buildStatusBand({
              thisInvoice: self._money(self.thisInvoice),
              amountPaid: self._money(self.amountPaid),
              totalOwed: self._money(self.netPayable),
              dueDate: self._dueDateText(),
              currencyUnit: self.currencyUnit
            }))
          }

          blocks.push(self.getItemsTableContent(pageItems, pageNum))

          if (isLastPage) {
            const summaryNode = buildSeekSummary({
              rows: summaryRows,
              netPayableLabel: self.showCifLabel ? 'Net Payable (C.I.F)' : 'Net Payable',
              netPayableValue: self._fmt(self.netPayable)
            })
            const pay = buildPaymentOptions({ bank: self.company?.bank || COMPANY_BANK })
            blocks.push({
              columns: [
                { width: '52%', stack: pay ? [pay] : [{ text: '' }] },
                { width: '48%', stack: [summaryNode] }
              ],
              columnGap: 16,
              margin: [0, 8, 0, 4]
            })

            const rem = buildRemarks({ text: self.remark })
            if (rem) blocks.push(rem)
          }

          return blocks
        }
      )
    }
  }

  async generatePDF({ preview = false } = {}) {
    await this.preparePDF()
    const pdfMake = initPdfMake()
    const docDefinition = this.getDocDefinition()
    if (preview) docDefinition.watermark = createPreviewWatermark({ opacity: INVOICE_WATERMARK_OPACITY })
    return pdfMake.createPdf(docDefinition)
  }

  async downloadPDF() {
    const pdf = await this.generatePDF()
    const filename = `Invoice_${this.invoiceNo}_${dayjs().format('YYYYMMDD')}.pdf`
    pdf.download(filename)
  }

  async openPDF({ preview = false } = {}) {
    const pdf = await this.generatePDF({ preview })
    pdf.open()
  }

  async getPreviewUrl() {
    const pdf = await this.generatePDF({ preview: true })
    return new Promise(resolve => {
      pdf.getBlob(blob => resolve(URL.createObjectURL(blob)))
    })
  }

  _generateInvoiceNumber() {
    const date = dayjs()
    const timestamp = date.format('YYMMDDHHmmss')
    return `INV-${timestamp}`
  }
}
