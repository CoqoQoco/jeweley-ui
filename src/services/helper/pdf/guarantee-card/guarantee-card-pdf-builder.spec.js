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

describe('GuaranteeCardPdfBuilder default A4', () => {
  it('ยังเป็น A4 มี rect ต่อการ์ด', () => {
    const def = new GuaranteeCardPdfBuilder(makeCards(3)).getDocDefinition()
    expect(def.pageSize).toBe('A4')
    expect(countRects(def)).toBe(3)
  })
})
