import { describe, it, expect } from 'vitest'
import { GuaranteeCardPdfBuilder } from './guarantee-card-pdf-builder.js'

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
    expect(cols[1].text).toBe('ABC Jewelry')
  })

  it('ชื่อยาว → ลดฟอนต์ให้พอดี และยาวมาก → ตัดด้วย …', async () => {
    const { fitCompanyName } = await import('./guarantee-card-pdf-builder.js')
    expect(fitCompanyName('ABC', false).fontSize).toBe(15)
    const long = fitCompanyName('A Very Long Company Name For Jewelry Trading Co.,Ltd.', true)
    expect(long.fontSize).toBeLessThan(15)
    expect(long.fontSize).toBeGreaterThanOrEqual(8)
    const huge = fitCompanyName('X'.repeat(80), true)
    expect(huge.fontSize).toBe(8)
    expect(huge.text.endsWith('…')).toBe(true)
  })

  it('isCompanyNameTruncated: เฉพาะชื่อยาวเกินจนตัด และเฉพาะโหมด customer', async () => {
    const { isCompanyNameTruncated, fitCompanyName } = await import('./guarantee-card-pdf-builder.js')
    expect(fitCompanyName('ABC', false).truncated).toBe(false)
    expect(isCompanyNameTruncated({ mode: 'customer', name: 'ABC' })).toBe(false)
    expect(isCompanyNameTruncated({ mode: 'customer', name: 'X'.repeat(80) })).toBe(true)
    expect(isCompanyNameTruncated({ mode: 'dk', name: 'X'.repeat(80) })).toBe(false)
  })

  it('showManufacturer เฉพาะ customer: เพิ่มบรรทัดใน stack', () => {
    const def = new GuaranteeCardPdfBuilder([maxRowsCard], { layout: 'card', brand: customerBrand }).getDocDefinition()
    expect(def.content[0].stack).toHaveLength(3)
    expect(def.content[0].stack[1].text).toContain('Manufactured by')
  })

  it('มีรูปสินค้า: รูปลง MANUFACTURER_HEIGHT เมื่อมีบรรทัด manufactured, ไม่งั้นคงเดิม', () => {
    const card = { ...maxRowsCard, imageBase64: 'data:image/png;base64,AAAA' }
    const imageY = (brand) => {
      const def = new GuaranteeCardPdfBuilder([card], { layout: 'card', brand }).getDocDefinition()
      return def.content.find((n) => n.columns?.[0]?.stack?.[0]?.image)?.absolutePosition.y
    }
    const base = imageY(undefined)
    expect(base).toBe(34)
    expect(imageY({ ...customerBrand, showManufacturer: false })).toBe(base)
    const shifted = imageY(customerBrand)
    expect(shifted - base).toBeCloseTo(5.5 * 1.3 + 2, 5)
    expect(shifted + 52).toBeLessThan(119)
  })

  it('mode customer แต่ชื่อว่าง → ถอยกลับเป็น dk', () => {
    const def = new GuaranteeCardPdfBuilder([maxRowsCard], {
      layout: 'card',
      brand: { ...customerBrand, name: '  ' }
    }).getDocDefinition()
    expect(headerOf(def).columns[1].text).toBe('Duang Kaew Jewelry Manufacturer Co.,Ltd.')
    expect(def.content[0].stack).toHaveLength(2)
  })

  it('การ์ดแถวเยอะ + manufactured ไม่ล้น และ fit คิดหักบรรทัดนั้น', async () => {
    const { fitGuaranteeCardFont, isGuaranteeCardOverflow } = await import('./guarantee-card-pdf-builder.js')
    const withLine = fitGuaranteeCardFont(maxRowsCard, 6, customerBrand)
    const without = fitGuaranteeCardFont(maxRowsCard, 6)
    expect(withLine.fits).toBe(true)
    expect(withLine.fontSize).toBeLessThanOrEqual(without.fontSize)
    expect(isGuaranteeCardOverflow(maxRowsCard, customerBrand)).toBe(false)
  })

  it('ข้อความยาวที่พอดีพอดีโดยไม่มีบรรทัด manufactured → ล้นเมื่อเปิด', async () => {
    const { fitGuaranteeCardFont, isGuaranteeCardOverflow } = await import('./guarantee-card-pdf-builder.js')
    let found = null
    for (let n = 5; n < 80 && !found; n++) {
      const card = { code: 'C', goodsSpecify: 'Word '.repeat(n), gemRows: [] }
      if (!fitGuaranteeCardFont(card).fits) break
      if (isGuaranteeCardOverflow(card, customerBrand)) found = card
    }
    expect(found).not.toBeNull()
  })
})
