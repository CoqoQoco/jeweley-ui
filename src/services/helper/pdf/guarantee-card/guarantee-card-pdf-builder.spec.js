import { describe, it, expect, vi, beforeEach } from 'vitest'

const pdfMocks = vi.hoisted(() => ({ createPdf: vi.fn() }))
vi.mock('@/services/utils/pdf-make', () => ({ initPdfMake: () => ({ createPdf: pdfMocks.createPdf }) }))
import { GuaranteeCardPdfBuilder, normalizeGuaranteeBrand, isCompanyNameTruncated, REPORT_TITLE } from './guarantee-card-pdf-builder.js'

const PT_PER_MM = 72 / 25.4

function makeCards(n) {
  return Array.from({ length: n }, (_, i) => ({
    selected: true,
    stockNumber: `DK-${i}`,
    code: `C${i}`,
    goodsSpecify: 'Ring',
    goldWeight: '3.2',
    gemRows: []
  }))
}

function countRects(def) {
  return JSON.stringify(def).split('"type":"rect"').length - 1
}

function countPageBreaks(def) {
  return def.content.filter((n) => n.pageBreak === 'before').length
}

describe('GuaranteeCardPdfBuilder layout card', () => {
  it('1 การ์ด = 1 หน้า (pageBreak = จำนวนการ์ด - 1)', () => {
    const def = new GuaranteeCardPdfBuilder(makeCards(3), { layout: 'card' }).getDocDefinition()
    expect(countPageBreaks(def)).toBe(2)
  })

  it('ขนาดหน้า = ขนาดการ์ด CR80 และ margin 0', () => {
    const def = new GuaranteeCardPdfBuilder(makeCards(1), { layout: 'card' }).getDocDefinition()
    expect(def.pageSize.width).toBeCloseTo(85.6 * PT_PER_MM, 3)
    expect(def.pageSize.height).toBeCloseTo(54 * PT_PER_MM, 3)
    expect(def.pageMargins).toEqual([0, 0, 0, 0])
  })

  it('ไม่มีกรอบตัด (rect)', () => {
    const def = new GuaranteeCardPdfBuilder(makeCards(2), { layout: 'card' }).getDocDefinition()
    expect(countRects(def)).toBe(0)
  })

  it('การ์ดที่ไม่ได้เลือกไม่ถูกนับ', () => {
    const cards = makeCards(3)
    cards[1].selected = false
    const def = new GuaranteeCardPdfBuilder(cards, { layout: 'card' }).getDocDefinition()
    expect(countPageBreaks(def)).toBe(1)
  })
})

describe('GuaranteeCardPdfBuilder layout a4 / default', () => {
  it('ไม่ส่ง layout → card layout', () => {
    const def = new GuaranteeCardPdfBuilder(makeCards(2)).getDocDefinition()
    expect(def.pageSize.width).toBeCloseTo(85.6 * PT_PER_MM, 3)
  })

  it('layout a4 → A4 มี rect ต่อการ์ด', () => {
    const def = new GuaranteeCardPdfBuilder(makeCards(3), { layout: 'a4' }).getDocDefinition()
    expect(def.pageSize).toBe('A4')
    expect(countRects(def)).toBe(3)
  })
})

describe('Goods Specify fit', () => {
  const longest = '18K NECKLACE WG D/RU/SA/EM/YS'

  it('ข้อความสั้น → ฟอนต์เต็ม 7.5 และพอดี', async () => {
    const { fitGuaranteeCardFont } = await import('./guarantee-card-pdf-builder.js')
    expect(fitGuaranteeCardFont({ code: 'C', goodsSpecify: 'Ring', goldWeight: '3.2', gemRows: [] })).toEqual({
      fontSize: 7.5,
      fits: true
    })
  })

  it('withGems ยาวสุด → ลดฟอนต์และ fits', async () => {
    const { expandGoodsSpecify } = await import('./goods-specify-expand.js')
    const { fitGuaranteeCardFont } = await import('./guarantee-card-pdf-builder.js')
    const goodsSpecify = expandGoodsSpecify(longest, { style: 'withGems' })
    const res = fitGuaranteeCardFont({ code: 'C', goodsSpecify, goldWeight: '3.2', gemRows: [] })
    expect(res.fits).toBe(true)
  })

  it('ยาวเกินจริง → fits=false และ PDF ยังใช้ฟอนต์เล็กสุด', async () => {
    const { fitGuaranteeCardFont, isGuaranteeCardOverflow } = await import('./guarantee-card-pdf-builder.js')
    const card = { code: 'C', goodsSpecify: 'Very Long Words '.repeat(40), gemRows: [] }
    expect(fitGuaranteeCardFont(card)).toEqual({ fontSize: 5, fits: false })
    expect(isGuaranteeCardOverflow(card)).toBe(true)
  })
})

describe('Guarantee card brand', () => {
  const maxRowsCard = {
    selected: true,
    code: 'C1',
    goodsSpecify: '18K Yellow Gold Necklace with Diamond',
    goldWeight: '12.5',
    gemRows: [
      { name: 'Ruby', weight: '1.20' },
      { name: 'Sapphire', weight: '0.80' },
      { name: 'Emerald', weight: '0.50' },
      { name: 'Yellow Sapphire', weight: '0.30' }
    ],
    diamondWeight: '0.45',
    diamondQuality: 'G Color'
  }
  const customerBrand = { mode: 'customer', name: 'ABC Jewelry', logoDataUrl: null, showManufacturer: true }

  function headerOf(def) {
    return def.content[0].stack[0]
  }

  it('dk header ไม่เปลี่ยน: ชื่อดวงแก้ว 15pt + ไม่มีบรรทัด manufactured', () => {
    const def = new GuaranteeCardPdfBuilder([maxRowsCard], { layout: 'card' }).getDocDefinition()
    const name = headerOf(def).columns[1]
    expect(name.text).toBe('Duang Kaew Jewelry Manufacturer Co.,Ltd.')
    expect(name.fontSize).toBe(15)
    expect(def.content[0].stack).toHaveLength(2)
    expect(JSON.stringify(def)).not.toContain('Manufactured by')
  })

  it('ตารางข้อมูล: label/ค่า/":" ตัวหนาทั้งหมด และเส้นลายเซ็นดำ + ตำแหน่งตัวหนา', () => {
    const def = new GuaranteeCardPdfBuilder([maxRowsCard], { layout: 'card' }).getDocDefinition()
    const body = def.content[0].stack[1].columns[0].table.body
    body.forEach((row) => row.forEach((cell) => expect(cell.bold).toBe(true)))
    const sig = def.content.find((n) => n.columns?.[0]?.stack?.[0]?.canvas)
    const [line, title] = sig.columns[0].stack
    expect(line.canvas[0].lineColor).toBe('#000000')
    expect(line.canvas[0].lineWidth).toBeGreaterThanOrEqual(0.75)
    expect(title.bold).toBe(true)
  })

  it('customer ไม่มีโลโก้ → ชื่อลูกค้าเริ่มซ้ายสุด', () => {
    const b = new GuaranteeCardPdfBuilder([maxRowsCard], { layout: 'card', brand: { ...customerBrand, showManufacturer: false } })
    const cols = headerOf(b.getDocDefinition()).columns
    expect(cols).toHaveLength(1)
    expect(cols[0].text).toBe('ABC Jewelry')
    expect(cols[0].margin[0]).toBe(0)
  })

  it('customer มีโลโก้ → โลโก้ + ชื่อ', () => {
    const logoDataUrl = 'data:image/png;base64,AAAA'
    const b = new GuaranteeCardPdfBuilder([maxRowsCard], { layout: 'card', brand: { ...customerBrand, logoDataUrl } })
    const cols = headerOf(b.getDocDefinition()).columns
    expect(cols).toHaveLength(2)
    expect(cols[0].stack[0].image).toBe(logoDataUrl)
    expect(cols[1].stack[0].text).toBe('ABC Jewelry')
  })

  it('ชื่อยาว → ลดฟอนต์ให้พอดี และยาวมาก → ตัดด้วย …', async () => {
    const { fitCompanyName } = await import('./guarantee-card-pdf-builder.js')
    expect(fitCompanyName('ABC', false).fontSize).toBe(14)
    const long = fitCompanyName('A Very Long Company Name For Jewelry Trading Co.,Ltd.', true)
    expect(long.fontSize).toBeLessThan(14)
    expect(long.fontSize).toBeGreaterThanOrEqual(7)
    const huge = fitCompanyName('X'.repeat(80), true)
    expect(huge.fontSize).toBe(7)
    expect(huge.text.endsWith('…')).toBe(true)
  })

  it('isCompanyNameTruncated: เฉพาะชื่อยาวเกินจนตัด และเฉพาะโหมด customer', async () => {
    const { isCompanyNameTruncated, fitCompanyName } = await import('./guarantee-card-pdf-builder.js')
    expect(fitCompanyName('ABC', false).truncated).toBe(false)
    expect(isCompanyNameTruncated({ mode: 'customer', name: 'ABC' })).toBe(false)
    expect(isCompanyNameTruncated({ mode: 'customer', name: 'X'.repeat(80) })).toBe(true)
    expect(isCompanyNameTruncated({ mode: 'dk', name: 'X'.repeat(80) })).toBe(false)
  })

  it('showManufacturer เฉพาะ customer: ไม่มีแถวแยก — ผู้ผลิตอยู่ในแถวหัวบัตรใต้ชื่อแบรนด์', () => {
    const def = new GuaranteeCardPdfBuilder([maxRowsCard], { layout: 'card', brand: customerBrand }).getDocDefinition()
    expect(def.content[0].stack).toHaveLength(2)
    const textStack = headerOf(def).columns[0].stack
    expect(textStack[0].text).toBe('ABC Jewelry')
    expect(textStack[0].fontSize).toBe(11.5)
    expect(textStack[0].bold).toBe(true)
    expect(textStack[0].font).toBeUndefined()
    expect(textStack[1].text).toBe('Manufactured by Duang Kaew Jewelry Manufacturer Co.,Ltd.')
  })

  it('บรรทัดผู้ผลิต: bold สีดำ #000 ไม่เล็กกว่า 5.5 และไม่ใหญ่กว่า 6.5', () => {
    const manu = (brand) =>
      headerOf(new GuaranteeCardPdfBuilder([maxRowsCard], { layout: 'card', brand }).getDocDefinition()).columns.at(-1)
        .stack[1]
    const noLogo = manu(customerBrand)
    expect(noLogo.bold).toBe(true)
    expect(noLogo.color).toBe('#000000')
    expect(noLogo.fontSize).toBe(6.5)
    const withLogo = manu({ ...customerBrand, logoDataUrl: 'data:image/png;base64,AAAA' })
    expect(withLogo.fontSize).toBeGreaterThanOrEqual(5.5)
    expect(withLogo.fontSize).toBeLessThanOrEqual(6.5)
    // ความกว้างจริง (28.7 x ขนาด) ต้องไม่เกินพื้นที่ข้างโลโก้
    const avail = 85.6 * PT_PER_MM - 16 - 20 - 4
    expect(withLogo.fontSize * 28.7).toBeLessThanOrEqual(avail)
  })

  it('มีรูปสินค้า: รูปไม่เลื่อนไม่ว่ามีบรรทัดผู้ผลิตหรือไม่', () => {
    const card = { ...maxRowsCard, imageBase64: 'data:image/png;base64,AAAA' }
    const imageY = (brand) => {
      const def = new GuaranteeCardPdfBuilder([card], { layout: 'card', brand }).getDocDefinition()
      return def.content.find((n) => n.columns?.[0]?.stack?.[0]?.image)?.absolutePosition.y
    }
    const base = imageY(undefined)
    expect(base).toBe(34)
    expect(imageY({ ...customerBrand, showManufacturer: false })).toBe(base)
    expect(imageY(customerBrand)).toBe(base)
  })

  it('mode customer แต่ชื่อว่าง → ถอยกลับเป็น dk', () => {
    const def = new GuaranteeCardPdfBuilder([maxRowsCard], {
      layout: 'card',
      brand: { ...customerBrand, name: '  ' }
    }).getDocDefinition()
    expect(headerOf(def).columns[1].text).toBe('Duang Kaew Jewelry Manufacturer Co.,Ltd.')
    expect(def.content[0].stack).toHaveLength(2)
  })

  it('การ์ดแถวเยอะสุด + manufactured ไม่ล้น และ body ไม่เล็กลงเพราะ brand', async () => {
    const { fitGuaranteeCardFont, isGuaranteeCardOverflow } = await import('./guarantee-card-pdf-builder.js')
    expect(fitGuaranteeCardFont(maxRowsCard, 6).fits).toBe(true)
    expect(isGuaranteeCardOverflow(maxRowsCard)).toBe(false)
    const def = new GuaranteeCardPdfBuilder([maxRowsCard], { layout: 'card', brand: customerBrand }).getDocDefinition()
    const base = new GuaranteeCardPdfBuilder([maxRowsCard], { layout: 'card' }).getDocDefinition()
    const fontOf = (d) => d.content[0].stack[1].columns[0].table.body[0][0].fontSize
    expect(fontOf(def)).toBe(fontOf(base))
  })

  it('ชื่อยาวเมื่อมีบรรทัดผู้ผลิต: เริ่ม 11.5pt (ชื่อไทย 10pt) ย่อทีละ 0.5 ถึง 7pt แล้วตัด …', async () => {
    const { fitCompanyName, isCompanyNameTruncated } = await import('./guarantee-card-pdf-builder.js')
    expect(fitCompanyName('ABC', true, true).fontSize).toBe(11.5)
    expect(fitCompanyName('บริษัท ภูผา ปุ๋ย จำกัด', true, true).fontSize).toBe(10)
    const mid = fitCompanyName('Siam Royal Fine Jewellery International', true, true)
    expect(mid.fontSize).toBeLessThan(11.5)
    expect(mid.fontSize).toBeGreaterThanOrEqual(7)
    expect((mid.fontSize * 2) % 1).toBe(0)
    expect(mid.truncated).toBe(false)
    const long = fitCompanyName('X'.repeat(80), true, true)
    expect(long.fontSize).toBe(7)
    expect(long.truncated).toBe(true)
    expect(long.text.endsWith('…')).toBe(true)
    const brand80 = { mode: 'customer', name: 'X'.repeat(80), logoDataUrl: 'data:image/png;base64,AAAA' }
    expect(isCompanyNameTruncated({ ...brand80, showManufacturer: true })).toBe(true)
    expect(isCompanyNameTruncated({ ...brand80, name: 'ABC Jewelry', showManufacturer: true })).toBe(false)
    const def = new GuaranteeCardPdfBuilder([maxRowsCard], { layout: 'card', brand: { ...brand80, showManufacturer: true } }).getDocDefinition()
    expect(headerOf(def).columns[1].stack[0].text.endsWith('…')).toBe(true)
  })

  it('ความกว้างชื่อ: สระบน/ล่าง/วรรณยุกต์ไทยไม่นับความกว้าง และ "…" อยู่ในค่าเผื่อ', async () => {
    const { fitCompanyName, textWidthEm } = await import('./guarantee-card-pdf-builder.js')
    expect(textWidthEm('ปุ๋')).toBe(textWidthEm('ป'))
    expect(textWidthEm('ผู้')).toBe(textWidthEm('ผ'))
    expect(textWidthEm('กิ่ง')).toBe(textWidthEm('กง'))
    expect(textWidthEm('…')).toBeGreaterThanOrEqual(0.714)
    const withMarks = 'ปุ๋ยผู้ภูมิกิ่ง'.repeat(5)
    const noMarks = 'ปยผภมกง'.repeat(5)
    expect(textWidthEm(withMarks)).toBe(textWidthEm(noMarks))
    expect(fitCompanyName(withMarks, true, false).fontSize).toBe(fitCompanyName(noMarks, true, false).fontSize)
  })

  it('ตัด "…" ชื่อไทยยาว: ไม่จบด้วยสระหน้า และไม่แยกเครื่องหมายบน/ล่างออกจากพยัญชนะ', async () => {
    const { fitCompanyName, textWidthEm } = await import('./guarantee-card-pdf-builder.js')
    const leading = /[\u0E40-\u0E44]$/
    const marksAtStart = /^[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/
    let cut = 0
    for (let i = 0; i < 40; i++) {
      const name = 'ก'.repeat(i) + 'เครื่องประดับ ปุ๋ยผู้ภูมิ แพทย์ โรงงาน ไทยเจริญ จำกัด'.repeat(2)
      const res = fitCompanyName(name, true, true)
      if (!res.truncated) continue
      cut += 1
      const body = res.text.slice(0, -1)
      expect(res.text.endsWith('…')).toBe(true)
      expect(leading.test(body)).toBe(false)
      expect(marksAtStart.test(body)).toBe(false)
      expect(body.endsWith(' ')).toBe(false)
      expect(name.startsWith(body)).toBe(true)
      expect(textWidthEm(res.text) * res.fontSize).toBeLessThanOrEqual(85.6 * (72 / 25.4) - 16 - 24)
    }
    expect(cut).toBeGreaterThan(0)
  })

  it('customer ไม่แสดงผู้ผลิต: ชื่อบรรทัดเดียว 14pt ChakraPetch Bold', () => {
    const def = new GuaranteeCardPdfBuilder([maxRowsCard], {
      layout: 'card',
      brand: { ...customerBrand, showManufacturer: false }
    }).getDocDefinition()
    expect(headerOf(def).columns[0].fontSize).toBe(14)
    expect(headerOf(def).columns[0].font).toBeUndefined()
    expect(headerOf(def).columns[0].bold).toBe(true)
    expect(JSON.stringify(def)).not.toContain('Manufactured by')
  })
})

function stubPdf() {
  pdfMocks.createPdf.mockReset()
  pdfMocks.createPdf.mockImplementation((def) => ({
    def,
    getBlob: (cb) => cb({ def }),
    download: vi.fn(),
    open: vi.fn()
  }))
}

describe('GuaranteeCardPdfBuilder — ลายน้ำตัวอย่างเฉพาะ preview', () => {
  beforeEach(stubPdf)

  function makeBuilder(layout) {
    const builder = new GuaranteeCardPdfBuilder(makeCards(1), { layout })
    builder.preparePDF = async () => {}
    return builder
  }

  it.each(['card', 'a4'])('layout %s: getPreviewUrl มี watermark แต่ getBlob/download/open ไม่มี', async (layout) => {
    URL.createObjectURL = vi.fn(() => 'blob:x')
    const builder = makeBuilder(layout)
    await builder.getPreviewUrl()
    await builder.getBlob()
    await builder.downloadPDF()
    await builder.openPDF()
    const defs = pdfMocks.createPdf.mock.calls.map((c) => c[0])
    expect(defs).toHaveLength(4)
    expect(defs[0].watermark.text).toBe('ตัวอย่าง')
    defs.slice(1).forEach((d) => expect(d.watermark).toBeUndefined())
  })
})

describe('Guarantee card brand report (Jewelry Report)', () => {
  const card = { selected: true, code: 'C1', goodsSpecify: 'Ring', goldWeight: '3.2', gemRows: [] }
  const build = (layout, brand) => new GuaranteeCardPdfBuilder([card], { layout, brand }).getDocDefinition()
  const headerOf = (def) => def.content[0].stack[0]

  it('normalizeGuaranteeBrand(report) คืนค่าสะอาด ไม่รับชื่อ/โลโก้ที่ส่งมา', () => {
    expect(normalizeGuaranteeBrand({ mode: 'report', name: 'ABC', logoDataUrl: 'data:x', showManufacturer: true })).toEqual({
      mode: 'report',
      name: '',
      logoDataUrl: null,
      showManufacturer: false
    })
    expect(isCompanyNameTruncated({ mode: 'report', name: 'X'.repeat(200) })).toBe(false)
  })

  it.each(['card', 'a4'])('layout %s: หัวเป็นข้อความ Jewelry Report คอลัมน์เดียว ไม่มีรูป/ไม่มี Duang Kaew', (layout) => {
    const def = build(layout, { mode: 'report', name: 'ABC', logoDataUrl: 'data:image/png;base64,AAAA', showManufacturer: true })
    const header = layout === 'card' ? headerOf(def) : def.content.find((n) => n.stack).stack[0]
    expect(header.columns).toHaveLength(1)
    expect(header.columns[0].text).toBe(REPORT_TITLE)
    expect(header.columns[0].image).toBeUndefined()
    const json = JSON.stringify(def)
    expect(json).not.toContain('Duang Kaew')
    expect(json).not.toContain('Manufactured by')
    expect(json).not.toContain('ABC')
  })

  it('สไตล์เดียวกับชื่อบริษัท DK และความสูงหัวเท่า DK (เนื้อหาไม่ขยับ)', () => {
    const dkName = headerOf(build('card', undefined)).columns[1]
    const report = headerOf(build('card', { mode: 'report' })).columns[0]
    expect(report.font).toBe(dkName.font)
    expect(report.bold).toBe(true)
    expect(report.fontSize).toBe(dkName.fontSize)
    expect(report.color).toBe(dkName.color)
    expect(report.margin[0]).toBe(0)
    // margin บน+ล่างของ report รวมกับข้อความต้องไม่ต่ำกว่า margin บนของ DK และความสูงขั้นต่ำ = โลโก้ 20pt
    expect(report.margin[1]).toBe(dkName.margin[1])
    expect(report.margin[1] + report.fontSize * 1.3 + report.margin[3]).toBeGreaterThanOrEqual(20)
    expect(headerOf(build('card', { mode: 'report' })).margin).toEqual(headerOf(build('card', undefined)).margin)
  })
})
