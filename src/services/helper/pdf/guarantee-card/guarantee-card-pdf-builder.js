import dayjs from 'dayjs'
import { initPdfMake } from '@/services/utils/pdf-make'
import { PDF_FONT, PDF_COLORS } from '@/services/helper/pdf/shared/pdf-theme.js'
import { prepareItemImages } from '@/services/helper/pdf/shared/pdf-images.js'

const PT_PER_MM = 72 / 25.4
const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89
const CARD_WIDTH_MM = 85.6
const CARD_HEIGHT_MM = 54
const GUTTER = 16
const CARDS_PER_COL = 2
const CARDS_PER_ROW = 4
const CARDS_PER_PAGE = CARDS_PER_COL * CARDS_PER_ROW
const CARD_PAD = 8
const RIGHT_COL_WIDTH = 78
const COMPANY_NAME = 'Duang Kaew Jewelry Manufacturer Co.,Ltd.'
const GUARANTEE_TEXT =
  'WE HEREBY GUARANTEE THAT DESCRIPTION STATED ABOVE IS TRUE AND CORRECT.'

const LABEL_COL_WIDTH = 70
const LABEL_GAP_WIDTH = 5
const FONT_STEPS = [7.5, 7, 6.5, 6, 5.5, 5]
// วัดจริงด้วย fontkit: ChakraPetch-Bold กว้างเฉลี่ย 0.51 สูงสุด 0.59 ของขนาดฟอนต์ (Regular เฉลี่ย 0.48 สูงสุด 0.56) — ค่าในตารางเป็นตัวหนาแล้ว จึงใช้ขอบบน
const VALUE_CHAR_WIDTH_RATIO = 0.6
const LABEL_CHAR_WIDTH_RATIO = 0.6
const LINE_HEIGHT_RATIO = 1.3
const ROW_PADDING = 1
const LOGO_SIZE = 20
const COMPANY_FONT_SIZE = 15
const COMPANY_MARGIN_TOP = 2
const HEADER_MARGIN_BOTTOM = 4
// ความสูง header = max(โลโก้, ชื่อบริษัท + margin บน) + margin ล่าง ตรงกับ headerRow ใน buildCardNodes
const HEADER_HEIGHT =
  Math.max(LOGO_SIZE, COMPANY_MARGIN_TOP + COMPANY_FONT_SIZE * LINE_HEIGHT_RATIO) + HEADER_MARGIN_BOTTOM
const FOOTER_GAP = 4
const MANUFACTURER_TEXT = 'Manufactured by Duang Kaew Jewelry Manufacturer Co.,Ltd.'
const MANUFACTURER_FONT_SIZE = 5.5
const MANUFACTURER_MARGIN_BOTTOM = 2
const MANUFACTURER_HEIGHT = MANUFACTURER_FONT_SIZE * LINE_HEIGHT_RATIO + MANUFACTURER_MARGIN_BOTTOM
const COMPANY_NAME_MIN_FONT_SIZE = 8
const COMPANY_NAME_CHAR_WIDTH_RATIO = 0.4
const COMPANY_NAME_MARGIN_LEFT = 4

const CARD_W_PT = CARD_WIDTH_MM * PT_PER_MM
const CARD_H_PT = CARD_HEIGHT_MM * PT_PER_MM
const VALUE_COL_WIDTH = CARD_W_PT - CARD_PAD * 2 - RIGHT_COL_WIDTH - LABEL_COL_WIDTH - LABEL_GAP_WIDTH - 1
// พื้นที่ตัวเนื้อหา = จาก (ท้าย header) ถึง (ต้น footer ที่ cardH - PAD - 8) หักช่องไฟ
const BODY_HEIGHT = CARD_H_PT - CARD_PAD - 8 - FOOTER_GAP - (CARD_PAD + HEADER_HEIGHT)

// brand ลูกค้าใช้ได้เมื่อ mode=customer และมีชื่อเท่านั้น — นอกนั้นถือเป็นแบรนด์ดวงแก้ว (ค่าเดิม)
export function normalizeGuaranteeBrand(brand) {
  const name = String(brand?.name || '').trim()
  if (brand?.mode !== 'customer' || !name) {
    return { mode: 'dk', name: '', logoDataUrl: null, showManufacturer: false }
  }
  return {
    mode: 'customer',
    name,
    logoDataUrl: brand.logoDataUrl || null,
    showManufacturer: brand.showManufacturer !== false
  }
}

export function isCompanyNameTruncated(brand) {
  const normalized = normalizeGuaranteeBrand(brand)
  if (normalized.mode !== 'customer') return false
  return fitCompanyName(normalized.name, !!brand.logoDataUrl).truncated
}

export function hasManufacturerLine(brand) {
  return normalizeGuaranteeBrand(brand).showManufacturer
}

function getBodyHeight(brand) {
  return BODY_HEIGHT - (hasManufacturerLine(brand) ? MANUFACTURER_HEIGHT : 0)
}

// ชื่อบริษัทลูกค้า: ลดฟอนต์ให้พอดี 1 บรรทัดในพื้นที่ header ที่เหลือ ถึงขั้นต่ำแล้วยังไม่พอ → ตัดท้ายด้วย …
export function fitCompanyName(name, hasLogo) {
  const available = CARD_W_PT - CARD_PAD * 2 - (hasLogo ? LOGO_SIZE : 0) - (hasLogo ? COMPANY_NAME_MARGIN_LEFT : 0)
  const widthAt = (size, text) => text.length * size * COMPANY_NAME_CHAR_WIDTH_RATIO
  let size = COMPANY_FONT_SIZE
  while (size > COMPANY_NAME_MIN_FONT_SIZE && widthAt(size, name) > available) {
    size = Math.max(COMPANY_NAME_MIN_FONT_SIZE, size - 0.5)
  }
  if (widthAt(size, name) <= available) return { text: name, fontSize: size, truncated: false }
  const maxChars = Math.max(1, Math.floor(available / (size * COMPANY_NAME_CHAR_WIDTH_RATIO)) - 1)
  return { text: `${name.slice(0, maxChars)}…`, fontSize: size, truncated: true }
}

export function getGuaranteeInfoRows(card) {
  const rows = []
  const push = (label, value) => {
    if (value === '' || value === null || value === undefined) return
    rows.push({ label, value })
  }

  push('Code', card.code)
  push('Goods Specify', card.goodsSpecify)
  push(card.isSilver ? 'Silver Weight' : 'Gold Weight', card.goldWeight ? `${card.goldWeight} g.` : '')
  ;(card.gemRows || []).forEach((g) => {
    if (!g || !g.name || g.weight === '' || g.weight === null || g.weight === undefined) return
    push(`${g.name} Weight`, `${g.weight} cts.`)
  })
  push('Diamond Weight', card.diamondWeight ? `${card.diamondWeight} cts.` : '')
  push('Quality of Diamond', card.diamondQuality)

  return rows
}

function estimateLines(text, width, fontSize, charRatio) {
  const charsPerLine = Math.max(1, Math.floor(width / (fontSize * charRatio)))
  let lines = 1
  let used = 0
  String(text)
    .split(/\s+/)
    .filter(Boolean)
    .forEach((word) => {
      const len = word.length
      if (used === 0) {
        used = len
      } else if (used + 1 + len <= charsPerLine) {
        used += 1 + len
      } else {
        lines += 1
        used = len
      }
      while (used > charsPerLine) {
        lines += 1
        used -= charsPerLine
      }
    })
  return lines
}

function estimateRowsHeight(rows, fontSize) {
  return rows.reduce((sum, row) => {
    const lines = Math.max(
      estimateLines(row.label, LABEL_COL_WIDTH, fontSize, LABEL_CHAR_WIDTH_RATIO),
      estimateLines(row.value, VALUE_COL_WIDTH, fontSize, VALUE_CHAR_WIDTH_RATIO)
    )
    return sum + lines * fontSize * LINE_HEIGHT_RATIO + ROW_PADDING
  }, 0)
}

// เลือกขนาดฟอนต์ใหญ่สุด (ไม่เกิน maxFont) ที่ข้อความทุกแถวห่อบรรทัดแล้วไม่ล้นเขตเหนือข้อความ footer
// ใช้ char-width heuristic (ChakraPetch กว้างประมาณ 0.56-0.6 ของขนาดฟอนต์) — ใช้ร่วมกันทั้ง PDF และคำเตือนใน modal
export function fitGuaranteeCardFont(card, maxFont = FONT_STEPS[0], brand = null) {
  const rows = getGuaranteeInfoRows(card)
  const steps = FONT_STEPS.filter((f) => f <= maxFont)
  const candidates = steps.length ? steps : [FONT_STEPS[FONT_STEPS.length - 1]]
  const found = candidates.find((f) => estimateRowsHeight(rows, f) <= getBodyHeight(brand))
  if (found) return { fontSize: found, fits: true }
  return { fontSize: candidates[candidates.length - 1], fits: false }
}

export function isGuaranteeCardOverflow(card, brand = null) {
  return !fitGuaranteeCardFont(card, FONT_STEPS[0], brand).fits
}

export class GuaranteeCardPdfBuilder {
  constructor(cards, options = {}) {
    this.cards = Array.isArray(cards) ? cards : []
    this.signerTitle = options.signerTitle || 'General Manager'
    this.invoiceNumber = options.invoiceNumber || ''
    this.layout = options.layout === 'a4' ? 'a4' : 'card'
    this.brand = normalizeGuaranteeBrand(options.brand)

    this.logoBase64 = null

    this.cardW = CARD_WIDTH_MM * PT_PER_MM
    this.cardH = CARD_HEIGHT_MM * PT_PER_MM
    this.gutter = GUTTER
    this.leftMargin = (PAGE_WIDTH - (CARDS_PER_COL * this.cardW + this.gutter)) / 2
    this.topMargin = (PAGE_HEIGHT - (CARDS_PER_ROW * this.cardH + (CARDS_PER_ROW - 1) * this.gutter)) / 2
  }

  async preparePDF() {
    if (!this.logoBase64) {
      try {
        const logoPath = new URL('@/assets/duangkaew-icon.png', import.meta.url).href
        this.logoBase64 = await this.loadImageAsBase64(logoPath)
      } catch (error) {
        console.error('Failed to load logo:', error)
      }
    }

    await prepareItemImages(this.getSelectedCards())

    return this
  }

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

  getSelectedCards() {
    return this.cards.filter((c) => c.selected !== false)
  }

  getCardPosition(indexOnPage) {
    const col = indexOnPage % CARDS_PER_COL
    const row = Math.floor(indexOnPage / CARDS_PER_COL)
    return {
      x: this.leftMargin + col * (this.cardW + this.gutter),
      y: this.topMargin + row * (this.cardH + this.gutter)
    }
  }

  noBorderLayout() {
    return {
      hLineWidth: () => 0,
      vLineWidth: () => 0,
      paddingLeft: () => 0,
      paddingRight: () => 0,
      paddingTop: () => 0,
      paddingBottom: () => 1
    }
  }

  normalizeImage(imageBase64) {
    if (!imageBase64) return null
    return imageBase64.startsWith('data:image') ? imageBase64 : `data:image/png;base64,${imageBase64}`
  }

  buildInfoTableBody(card, fontSize = 7.5) {
    const rows = getGuaranteeInfoRows(card).map(({ label, value }) => [
      { text: label, bold: true, fontSize, margin: [0, 0, 0, 0] },
      { text: ':', bold: true, fontSize, margin: [0, 0, 0, 0] },
      { text: value, bold: true, fontSize, margin: [0, 0, 0, 0] }
    ])

    return rows.length ? rows : [[{ text: '', border: [false, false, false, false] }, '', '']]
  }

  buildHeaderColumns() {
    if (this.brand.mode !== 'customer') {
      return [
        this.logoBase64
          ? { image: this.logoBase64, width: LOGO_SIZE, height: LOGO_SIZE }
          : { text: '', width: LOGO_SIZE },
        {
          text: COMPANY_NAME,
          font: 'AngsanaNew',
          bold: true,
          fontSize: COMPANY_FONT_SIZE,
          color: PDF_COLORS.primary,
          margin: [COMPANY_NAME_MARGIN_LEFT, COMPANY_MARGIN_TOP, 0, 0]
        }
      ]
    }

    const logo = this.normalizeImage(this.brand.logoDataUrl)
    const fitted = fitCompanyName(this.brand.name, !!logo)
    // ฟอนต์เล็กลง → เติม margin บน/ล่างเท่ากัน ให้ความสูง header คงที่ (เนื้อหาไม่ขยับ)
    const extra = ((COMPANY_FONT_SIZE - fitted.fontSize) * LINE_HEIGHT_RATIO) / 2
    return [
      ...(logo ? [{ width: LOGO_SIZE, stack: [{ image: logo, fit: [LOGO_SIZE, LOGO_SIZE] }] }] : []),
      {
        width: '*',
        text: fitted.text,
        font: 'AngsanaNew',
        bold: true,
        fontSize: fitted.fontSize,
        color: PDF_COLORS.primary,
        margin: [logo ? COMPANY_NAME_MARGIN_LEFT : 0, COMPANY_MARGIN_TOP + extra, 0, extra]
      }
    ]
  }

  buildManufacturerLine() {
    return {
      text: MANUFACTURER_TEXT,
      fontSize: MANUFACTURER_FONT_SIZE,
      color: PDF_COLORS.darkGray,
      margin: [0, 0, 0, MANUFACTURER_MARGIN_BOTTOM]
    }
  }

  buildCardNodes(card, cardX, cardY) {
    const contentW = this.cardW - CARD_PAD * 2
    const leftColW = contentW - RIGHT_COL_WIDTH
    const rightColX = cardX + this.cardW - CARD_PAD - RIGHT_COL_WIDTH

    const headerRow = {
      columns: this.buildHeaderColumns(),
      columnGap: 0,
      margin: [0, 0, 0, HEADER_MARGIN_BOTTOM]
    }

    // จำนวนแถวเยอะหรือข้อความยาว → ลดขนาดฟอนต์เป็นขั้นบันไดเพื่อไม่ให้ล้นทับ footer/ลายเซ็น
    const rowCount = getGuaranteeInfoRows(card).length
    const rowFont = rowCount >= 8 ? 6 : rowCount > 6 ? 6.5 : 7.5
    const bodyFont = fitGuaranteeCardFont(card, rowFont, this.brand).fontSize
    const tableBody = this.buildInfoTableBody(card, bodyFont)

    const bodyRow = {
      columns: [
        {
          width: leftColW,
          table: {
            widths: [LABEL_COL_WIDTH, LABEL_GAP_WIDTH, '*'],
            body: tableBody
          },
          layout: this.noBorderLayout()
        }
      ]
    }

    const contentStack = {
      stack: this.brand.showManufacturer ? [headerRow, this.buildManufacturerLine(), bodyRow] : [headerRow, bodyRow],
      absolutePosition: { x: cardX + CARD_PAD, y: cardY + CARD_PAD },
      width: contentW
    }

    // absolutePosition ไม่ honor width บน text node ตรงๆ — ต้องห่อด้วย columns เพื่อบังคับความกว้าง
    const footerNode = {
      columns: [{ width: contentW, text: GUARANTEE_TEXT, bold: true, fontSize: 5.6, alignment: 'center' }],
      absolutePosition: { x: cardX + CARD_PAD, y: cardY + this.cardH - CARD_PAD - 8 }
    }

    const nodes = [contentStack, footerNode]

    // รูปสินค้าและลายเซ็น — วางตำแหน่งแยกเป็น absolute อิสระ ยึดมุมขวาล่างของการ์ดเสมอ
    // (ไม่ปล่อยเป็น flow stack เพราะเมื่อไม่มีรูป เนื้อหาจะลอยขึ้นไปใกล้ header)
    const imageData = this.normalizeImage(card.imageBase64)
    // บรรทัด Manufactured by ดันเนื้อหาลง MANUFACTURER_HEIGHT → รูปต้องลงตามเพื่อไม่ทับบรรทัดนั้น (ขอบล่างรูปยังเหนือเส้นลายเซ็น ~119pt)
    const imageY = cardY + CARD_PAD + 26 + (this.brand.showManufacturer ? MANUFACTURER_HEIGHT : 0)
    if (imageData) {
      nodes.push({
        columns: [
          {
            width: RIGHT_COL_WIDTH,
            stack: [{ image: imageData, fit: [72, 52], alignment: 'center' }]
          }
        ],
        absolutePosition: { x: rightColX, y: imageY }
      })
    }

    const lineLength = 60
    const lineX1 = (RIGHT_COL_WIDTH - lineLength) / 2
    nodes.push({
      columns: [
        {
          width: RIGHT_COL_WIDTH,
          stack: [
            {
              canvas: [
                {
                  type: 'line',
                  x1: lineX1,
                  y1: 0,
                  x2: lineX1 + lineLength,
                  y2: 0,
                  lineWidth: 0.75,
                  lineColor: '#000000'
                }
              ]
            },
            { text: this.signerTitle, bold: true, fontSize: 6.5, alignment: 'center', margin: [0, 2, 0, 0] }
          ]
        }
      ],
      absolutePosition: { x: rightColX, y: cardY + this.cardH - CARD_PAD - 8 - 18 }
    })

    return nodes
  }

  // โหมดบัตร (CR80) — 1 การ์ด = 1 หน้า ขนาดหน้า = ขนาดการ์ด ไม่มีกรอบ/ช่องไฟ (เครื่องพิมพ์บัตรตัดขอบเอง)
  getCardDocDefinition() {
    const selectedCards = this.getSelectedCards()
    const content = []

    selectedCards.forEach((card, idx) => {
      if (idx > 0) {
        content.push({ text: '', pageBreak: 'before' })
      }
      content.push(...this.buildCardNodes(card, 0, 0))
    })

    return {
      pageSize: { width: this.cardW, height: this.cardH },
      pageMargins: [0, 0, 0, 0],
      content,
      defaultStyle: {
        font: PDF_FONT,
        fontSize: 7.5,
        color: '#000000'
      }
    }
  }

  getDocDefinition() {
    if (this.layout === 'card') return this.getCardDocDefinition()

    const selectedCards = this.getSelectedCards()
    const totalPages = Math.max(1, Math.ceil(selectedCards.length / CARDS_PER_PAGE))
    const content = []

    for (let page = 0; page < totalPages; page++) {
      if (page > 0) {
        content.push({ text: '', pageBreak: 'before' })
      }

      const pageCards = selectedCards.slice(page * CARDS_PER_PAGE, page * CARDS_PER_PAGE + CARDS_PER_PAGE)

      const rects = pageCards.map((_card, idx) => {
        const { x, y } = this.getCardPosition(idx)
        return {
          type: 'rect',
          x,
          y,
          w: this.cardW,
          h: this.cardH,
          r: 8,
          lineWidth: 0.75,
          lineColor: '#333333'
        }
      })
      content.push({ canvas: rects, absolutePosition: { x: 0, y: 0 } })

      pageCards.forEach((card, idx) => {
        const { x, y } = this.getCardPosition(idx)
        content.push(...this.buildCardNodes(card, x, y))
      })
    }

    return {
      pageSize: 'A4',
      pageMargins: [0, 0, 0, 0],
      content,
      defaultStyle: {
        font: PDF_FONT,
        fontSize: 7.5,
        color: '#000000'
      }
    }
  }

  async generatePDF() {
    try {
      await this.preparePDF()
      const pdfMake = initPdfMake()
      const docDefinition = this.getDocDefinition()
      return pdfMake.createPdf(docDefinition)
    } catch (error) {
      console.error('Error generating PDF:', error)
      throw error
    }
  }

  async downloadPDF() {
    try {
      const pdf = await this.generatePDF()
      const fileName = `GuaranteeCard_${this.invoiceNumber}_${dayjs().format('YYYYMMDD')}.pdf`
      pdf.download(fileName)
    } catch (error) {
      console.error('Error downloading PDF:', error)
      throw error
    }
  }

  async openPDF() {
    try {
      const pdf = await this.generatePDF()
      pdf.open()
    } catch (error) {
      console.error('Error opening PDF:', error)
      throw error
    }
  }

  async getBlob() {
    const pdf = await this.generatePDF()
    return new Promise((resolve) => {
      pdf.getBlob((blob) => resolve(blob))
    })
  }

  async getPreviewUrl() {
    const pdf = await this.generatePDF()
    return new Promise((resolve) => {
      pdf.getBlob((blob) => resolve(URL.createObjectURL(blob)))
    })
  }
}
