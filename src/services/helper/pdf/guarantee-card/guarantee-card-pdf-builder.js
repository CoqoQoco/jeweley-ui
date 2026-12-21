import dayjs from 'dayjs'
import { initPdfMake } from '@/services/utils/pdf-make'
import { PDF_FONT, PDF_COLORS } from '@/services/helper/pdf/shared/pdf-theme.js'
import { prepareItemImages } from '@/services/helper/pdf/shared/pdf-images.js'
import { createPreviewWatermark } from '@/services/helper/pdf/shared/pdf-watermark.js'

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
export const REPORT_TITLE = 'Jewelry Report'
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
// แบบ B: บรรทัดผู้ผลิตอยู่ในแถวหัวบัตร ใต้ชื่อแบรนด์ (ไม่กินพื้นที่ body) — ChakraPetch Bold สีดำ
const MANUFACTURER_FONT_SIZE = 6.5
const MANUFACTURER_MIN_FONT_SIZE = 5.5
// วัดจริงด้วย fontkit: ข้อความ MANUFACTURER_TEXT ใน ChakraPetch-Bold กว้าง 28.652 เท่าของขนาดฟอนต์ (ปัดขึ้นเผื่อ)
const MANUFACTURER_WIDTH_PER_PT = 28.7
const MANUFACTURER_LINE_HEIGHT = 0.9
// ชื่อแบรนด์ลูกค้า: ChakraPetch Bold (มี glyph ไทย) — บีบ lineHeight เมื่อมีบรรทัดผู้ผลิต ให้ ชื่อ + ผู้ผลิต รวมไม่เกิน LOGO_SIZE
const BRAND_FONT_SIZE = 14
// ไทยมีสระล่างยาว ~0.37 เท่าฟอนต์ (ละติน ~0.22) — เริ่มเล็กกว่าเพื่อไม่ให้หางทับบรรทัดผู้ผลิต
const BRAND_FONT_SIZE_WITH_MANUFACTURER = 11.5
const BRAND_FONT_SIZE_WITH_MANUFACTURER_THAI = 10
const THAI_CHAR = /[\u0E00-\u0E7F]/
const BRAND_MIN_FONT_SIZE = 7
const BRAND_NAME_LINE_HEIGHT_WITH_MANUFACTURER = 0.8
const COMPANY_NAME_MARGIN_LEFT = 4

const CARD_W_PT = CARD_WIDTH_MM * PT_PER_MM
const CARD_H_PT = CARD_HEIGHT_MM * PT_PER_MM
const VALUE_COL_WIDTH = CARD_W_PT - CARD_PAD * 2 - RIGHT_COL_WIDTH - LABEL_COL_WIDTH - LABEL_GAP_WIDTH - 1
// พื้นที่ตัวเนื้อหา = จาก (ท้าย header) ถึง (ต้น footer ที่ cardH - PAD - 8) หักช่องไฟ
const BODY_HEIGHT = CARD_H_PT - CARD_PAD - 8 - FOOTER_GAP - (CARD_PAD + HEADER_HEIGHT)

// brand ลูกค้าใช้ได้เมื่อ mode=customer และมีชื่อเท่านั้น · mode=report = หัว "Jewelry Report" ไม่มีแบรนด์ดวงแก้ว — นอกนั้นถือเป็นแบรนด์ดวงแก้ว (ค่าเดิม)
export function normalizeGuaranteeBrand(brand) {
  if (brand?.mode === 'report') {
    return { mode: 'report', name: '', logoDataUrl: null, showManufacturer: false }
  }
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
  return fitCompanyName(normalized.name, !!brand.logoDataUrl, normalized.showManufacturer).truncated
}

// ความกว้างของ ChakraPetch-Bold (วัดจริงด้วย fontkit) หน่วยเท่าของขนาดฟอนต์ — ใช้ค่าขอบบนของแต่ละกลุ่มเพื่อไม่ให้ล้น
// ไทย: สระบน/ล่าง/วรรณยุกต์กว้าง 0; พยัญชนะ 0.33-0.72 (ฌ ญ ฒ ณ ~0.9); ละติน: แคบ ~0.28, ปกติ ≤0.70, กว้าง (M m W w @ %) ≤0.88
const THAI_ZERO_WIDTH = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/
const THAI_WIDE = /[\u0E0C\u0E0D\u0E11\u0E12\u0E13]/
const LATIN_NARROW = /[\s.,:;'`!|ijlI]/
const LATIN_WIDE = /[MmWw@%#]/
function charWidthEm(ch) {
  if (ch === '…') return 0.72
  if (THAI_ZERO_WIDTH.test(ch)) return 0
  if (THAI_WIDE.test(ch)) return 0.9
  if (THAI_CHAR.test(ch)) return 0.72
  if (LATIN_NARROW.test(ch)) return 0.28
  if (LATIN_WIDE.test(ch)) return 0.88
  return 0.7
}
export function textWidthEm(text) {
  return Array.from(text).reduce((sum, ch) => sum + charWidthEm(ch), 0)
}

function getHeaderTextWidth(hasLogo) {
  return CARD_W_PT - CARD_PAD * 2 - (hasLogo ? LOGO_SIZE : 0) - (hasLogo ? COMPANY_NAME_MARGIN_LEFT : 0)
}

// แบ่งเป็นกลุ่มอักษร: สระหน้า (เ แ โ ใ ไ) + พยัญชนะ + เครื่องหมายบน/ล่างที่ตามมา — ตัด "…" ทีละกลุ่มไม่ให้ค้างสระหน้าหรือแยกเครื่องหมายจากพยัญชนะ
const THAI_LEADING_VOWEL = /[\u0E40-\u0E44]/
function splitClusters(text) {
  const clusters = []
  let pendingLead = ''
  Array.from(text).forEach((ch) => {
    if (THAI_ZERO_WIDTH.test(ch) && clusters.length) {
      clusters[clusters.length - 1] += ch
    } else if (THAI_LEADING_VOWEL.test(ch)) {
      pendingLead += ch
    } else {
      clusters.push(pendingLead + ch)
      pendingLead = ''
    }
  })
  if (pendingLead) clusters.push(pendingLead)
  return clusters
}

// ชื่อบริษัทลูกค้า: ลดฟอนต์ทีละ 0.5 ให้พอดี 1 บรรทัดในพื้นที่ header ที่เหลือ ถึงขั้นต่ำ (BRAND_MIN_FONT_SIZE) แล้วยังไม่พอ → ตัดท้ายด้วย …
// มีบรรทัดผู้ผลิต (แบบ B) → เริ่ม 11.5pt (ชื่อมีอักษรไทย 10pt), ไม่มี → เริ่ม 14pt
export function fitCompanyName(name, hasLogo, withManufacturer = false) {
  const available = getHeaderTextWidth(hasLogo)
  const manufacturerStart = THAI_CHAR.test(name) ? BRAND_FONT_SIZE_WITH_MANUFACTURER_THAI : BRAND_FONT_SIZE_WITH_MANUFACTURER
  let size = withManufacturer ? manufacturerStart : BRAND_FONT_SIZE
  while (size > BRAND_MIN_FONT_SIZE && textWidthEm(name) * size > available) {
    size = Math.max(BRAND_MIN_FONT_SIZE, size - 0.5)
  }
  if (textWidthEm(name) * size <= available) return { text: name, fontSize: size, truncated: false }
  const clusters = splitClusters(name)
  let n = clusters.length
  const build = (count) => `${clusters.slice(0, count).join('').trimEnd()}…`
  while (n > 1 && textWidthEm(build(n)) * size > available) n -= 1
  return { text: build(n), fontSize: size, truncated: true }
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
export function fitGuaranteeCardFont(card, maxFont = FONT_STEPS[0]) {
  const rows = getGuaranteeInfoRows(card)
  const steps = FONT_STEPS.filter((f) => f <= maxFont)
  const candidates = steps.length ? steps : [FONT_STEPS[FONT_STEPS.length - 1]]
  const found = candidates.find((f) => estimateRowsHeight(rows, f) <= BODY_HEIGHT)
  if (found) return { fontSize: found, fits: true }
  return { fontSize: candidates[candidates.length - 1], fits: false }
}

export function isGuaranteeCardOverflow(card) {
  return !fitGuaranteeCardFont(card).fits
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
    if (this.brand.mode === 'report') {
      // ไม่มีโลโก้/ชื่อดวงแก้ว — ข้อความเดียวสไตล์เดียวกับชื่อบริษัท DK ความสูงคงที่เท่า header DK (เนื้อหาใต้หัวไม่ขยับ)
      const bottom = Math.max(0, LOGO_SIZE - COMPANY_MARGIN_TOP - COMPANY_FONT_SIZE * LINE_HEIGHT_RATIO)
      return [
        {
          width: '*',
          text: REPORT_TITLE,
          font: 'AngsanaNew',
          bold: true,
          fontSize: COMPANY_FONT_SIZE,
          color: PDF_COLORS.primary,
          margin: [0, COMPANY_MARGIN_TOP, 0, bottom]
        }
      ]
    }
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
    const fitted = fitCompanyName(this.brand.name, !!logo, this.brand.showManufacturer)
    if (this.brand.showManufacturer) {
      return [
        ...(logo ? [{ width: LOGO_SIZE, stack: [{ image: logo, fit: [LOGO_SIZE, LOGO_SIZE] }] }] : []),
        { width: '*', stack: this.buildBrandTextStack(fitted, !!logo), margin: [logo ? COMPANY_NAME_MARGIN_LEFT : 0, 0, 0, 0] }
      ]
    }
    // ฟอนต์เล็กลง → เติม margin บน/ล่างเท่ากัน ให้ความสูง header คงที่ LOGO_SIZE (เนื้อหาไม่ขยับ)
    const extra = Math.max(0, (LOGO_SIZE - fitted.fontSize * LINE_HEIGHT_RATIO) / 2)
    return [
      ...(logo ? [{ width: LOGO_SIZE, stack: [{ image: logo, fit: [LOGO_SIZE, LOGO_SIZE] }] }] : []),
      {
        width: '*',
        text: fitted.text,
        bold: true,
        fontSize: fitted.fontSize,
        color: PDF_COLORS.primary,
        margin: [logo ? COMPANY_NAME_MARGIN_LEFT : 0, extra, 0, extra]
      }
    ]
  }

  // ชื่อแบรนด์ + บรรทัดผู้ผลิต ซ้อนกัน 2 บรรทัด สูงรวมไม่เกิน LOGO_SIZE (ย่อผู้ผลิตได้ถึง MANUFACTURER_MIN_FONT_SIZE เมื่อความกว้างไม่พอ)
  buildBrandTextStack(fitted, hasLogo) {
    const manufacturerSize = Math.max(
      MANUFACTURER_MIN_FONT_SIZE,
      Math.min(MANUFACTURER_FONT_SIZE, Math.floor((getHeaderTextWidth(hasLogo) / MANUFACTURER_WIDTH_PER_PT) * 10) / 10)
    )
    const nameHeight = fitted.fontSize * LINE_HEIGHT_RATIO * BRAND_NAME_LINE_HEIGHT_WITH_MANUFACTURER
    const manufacturerHeight = manufacturerSize * LINE_HEIGHT_RATIO * MANUFACTURER_LINE_HEIGHT
    // ช่องไฟที่เหลือให้ความสูงรวมคงที่ LOGO_SIZE (เนื้อหาใต้หัวไม่ขยับ): 1/3 เหนือชื่อ, 2/3 ระหว่างชื่อกับผู้ผลิต (กันสระล่างไทยทับ)
    const slack = Math.max(0, LOGO_SIZE - nameHeight - manufacturerHeight)
    const top = slack / 3
    const gap = slack - top
    return [
      {
        text: fitted.text,
        bold: true,
        fontSize: fitted.fontSize,
        lineHeight: BRAND_NAME_LINE_HEIGHT_WITH_MANUFACTURER,
        color: PDF_COLORS.primary,
        margin: [0, top, 0, gap]
      },
      {
        text: MANUFACTURER_TEXT,
        bold: true,
        fontSize: manufacturerSize,
        lineHeight: MANUFACTURER_LINE_HEIGHT,
        color: '#000000',
        margin: [0, 0, 0, 0]
      }
    ]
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
    const bodyFont = fitGuaranteeCardFont(card, rowFont).fontSize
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
      stack: [headerRow, bodyRow],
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
    const imageY = cardY + CARD_PAD + 26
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

  async generatePDF({ preview = false } = {}) {
    try {
      await this.preparePDF()
      const pdfMake = initPdfMake()
      const docDefinition = this.getDocDefinition()
      if (preview) docDefinition.watermark = createPreviewWatermark()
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
    const pdf = await this.generatePDF({ preview: true })
    return new Promise((resolve) => {
      pdf.getBlob((blob) => resolve(URL.createObjectURL(blob)))
    })
  }
}
