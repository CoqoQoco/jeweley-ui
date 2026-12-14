import { describe, it, expect } from 'vitest'
import {
  buildPhotoCaption,
  chunkRows,
  toPhotoSheetItems,
  PhotoSheetPdfBuilder,
  PHOTO_SHEET_LAYOUTS,
  computeImageMaxPx,
  computePhotoSheetLayout
} from './photo-sheet-pdf-builder.js'

describe('photo-sheet-pdf-builder', () => {
  it('caption = ลำดับ) แล้วต่อรหัสแม่พิมพ์', () => {
    expect(buildPhotoCaption(8, 'NF742M559')).toBe('8) NF742M559')
    expect(buildPhotoCaption(1, '')).toBe('1) ')
  })

  it('chunkRows แบ่งแถวละ 4', () => {
    const rows = chunkRows([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(rows.map((r) => r.length)).toEqual([4, 4, 1])
  })

  it('toPhotoSheetItems เรียงลำดับ 1..n และถอยรหัส mold -> productNumber -> stockNumber', () => {
    const out = toPhotoSheetItems([
      { mold: 'M1', imagePath: 'a.jpg' },
      { productNumber: 'P2', imageBlobPath: 'Stock/b.jpg' },
      { stockNumber: 'S3' }
    ])
    expect(out.map((i) => `${i.seq}:${i.moldCode}`)).toEqual(['1:M1', '2:P2', '3:S3'])
    expect(out[0].imagePath).toBe('a.jpg')
    expect(out[2].imagePath).toBeNull()
  })

  it('รูปโหลดไม่ได้ -> กล่องว่างแต่ยังมี caption, แถวสุดท้ายเติมให้ครบ 4 คอลัมน์', () => {
    const builder = new PhotoSheetPdfBuilder({
      docNo: 'ZE028',
      items: [
        { seq: 1, moldCode: 'AA', imageBase64: 'data:image/png;base64,xx' },
        { seq: 2, moldCode: 'BB', imageBase64: null }
      ]
    })
    const def = builder.getDocDefinition()
    const row = def.content[0]
    expect(row.columns).toHaveLength(4)
    expect(row.columns[0].stack[0].image).toBeDefined()
    expect(row.columns[1].stack[0].canvas).toBeDefined()
    expect(row.columns[1].stack[1].text).toBe('2) BB')
  })

  it('header มีแค่เลขเอกสารกึ่งกลาง + เลขหน้า ไม่อยู่ใน content', () => {
    const def = new PhotoSheetPdfBuilder({ docNo: 'ZE028', items: [{ seq: 1, moldCode: 'AA' }] }).getDocDefinition()
    const h = def.header(2, 3)
    expect(h.columns).toHaveLength(3)
    expect(h.columns[1].text).toBe('ZE028')
    expect(h.columns[1].alignment).toBe('center')
    expect(h.columns[1].fontSize).toBe(22)
    expect(h.columns[2].text).toBe('2/3')
    expect(h.columns[2].alignment).toBe('right')
    expect(def.content.some((c) => c.text === 'ZE028')).toBe(false)
  })

  it('fair: header = INVOICE NO: {docNo}', () => {
    const def = new PhotoSheetPdfBuilder({ docNo: 'E-1', items: [], captionMode: 'fair' }).getDocDefinition()
    expect(def.header(1, 1).columns[1].text).toBe('INVOICE NO: E-1')
  })

  it('margin บนเว้นที่ให้ header, ซ้าย/ขวา/ล่างคงเดิม', () => {
    const def = new PhotoSheetPdfBuilder({ docNo: 'ZE028', items: [] }).getDocDefinition()
    expect(def.pageMargins).toEqual([30, 60, 30, 30])
  })

  it('docNo ว่าง -> header ว่างไม่พัง', () => {
    const def = new PhotoSheetPdfBuilder({ docNo: '', items: [] }).getDocDefinition()
    expect(def.header(1, 1).columns[1].text).toBe('')
    expect(def.content).toEqual([])
  })

  describe('layouts', () => {
    for (const layout of PHOTO_SHEET_LAYOUTS) {
      for (const mode of ['mold', 'fair']) {
        it(`${layout.n} รูป/หน้า (${mode}): rows × cell สูงไม่เกินหน้า และ cols พอดีความกว้าง`, () => {
          const c = computePhotoSheetLayout(layout.n, mode)
          expect(c.cols).toBe(layout.cols)
          expect(c.rows).toBe(layout.rows)
          expect(c.rows * c.cellHeight).toBeLessThanOrEqual(c.usableHeight)
          expect(c.cols * c.imageBox + (c.cols - 1) * c.columnGap).toBeLessThanOrEqual(c.usableWidth)
          expect(c.captionFont).toBeGreaterThanOrEqual(7)
          expect(c.imageBox).toBeGreaterThan(0)
        })
      }
    }

    it('default 16 = 4 คอลัมน์ x 4 แถว กล่องรูป 126 (เท่าเดิม)', () => {
      const def = new PhotoSheetPdfBuilder({ docNo: 'x', items: [{ seq: 1 }] })
      expect(def.layout.cols).toBe(4)
      expect(def.layout.rows).toBe(4)
      expect(def.layout.imageBox).toBe(126)
    })

    it('ขึ้นหน้าใหม่ทุก perPage (แถวสุดท้ายของหน้า pageBreak after ยกเว้นหน้าสุดท้าย)', () => {
      const items = Array.from({ length: 45 }, (_, i) => ({ seq: i + 1, moldCode: `M${i}` }))
      const rows = new PhotoSheetPdfBuilder({ docNo: 'x', items, perPage: 20 }).getDocDefinition().content
      expect(rows).toHaveLength(12)
      const breaks = rows.map((r, i) => (r.pageBreak ? i : -1)).filter((i) => i >= 0)
      expect(breaks).toEqual([4, 9])
      expect(rows.every((r) => r.unbreakable)).toBe(true)
    })

    it('fair caption: "No. n" ตัวหนา + "QTY: q" สองบรรทัด', () => {
      const items = toPhotoSheetItems([{ itemNo: 7, qty: 3, mold: 'M' }], { seqFromItemNo: true })
      const cell = new PhotoSheetPdfBuilder({ docNo: 'x', items, perPage: 20, captionMode: 'fair' }).getDocDefinition().content[0].columns[0]
      expect(cell.stack[1].text).toBe('No. 7')
      expect(cell.stack[1].bold).toBe(true)
      expect(cell.stack[2].text).toBe('QTY: 3')
    })

    it('mold caption ไม่เปลี่ยน และ seq ไม่ใช้ itemNo ถ้าไม่เปิด option', () => {
      const out = toPhotoSheetItems([{ itemNo: 9, mold: 'M' }])
      expect(out[0].seq).toBe(1)
      expect(toPhotoSheetItems([{ itemNo: 9 }], { seqFromItemNo: true })[0].seq).toBe(9)
      expect(toPhotoSheetItems([{}], { seqFromItemNo: true })[0].seq).toBe(1)
    })
  })

  it('docNo ยาว ~60 ตัว: header บรรทัดเดียว (noWrap) และลดขนาดตัวอักษร', () => {
    const long = 'X'.repeat(60)
    const col = new PhotoSheetPdfBuilder({ docNo: long, items: [], captionMode: 'fair' }).getDocDefinition().header(1, 1).columns[1]
    expect(col.noWrap).toBe(true)
    expect(col.fontSize).toBeLessThan(22)
    expect(col.fontSize).toBeGreaterThanOrEqual(12)
  })

  it('docNo สั้น: ขนาด 22 เดิม · ยาวเกินมาก: ตัดด้วย …', () => {
    const short = new PhotoSheetPdfBuilder({ docNo: 'ZE028', items: [] }).getDocDefinition().header(1, 1).columns[1]
    expect(short.fontSize).toBe(22)
    const huge = new PhotoSheetPdfBuilder({ docNo: 'Y'.repeat(300), items: [] }).getDocDefinition().header(1, 1).columns[1]
    expect(huge.text.endsWith('…')).toBe(true)
    expect(huge.fontSize).toBe(12)
  })

  it('computeImageMaxPx = ceil(box*3) ไม่เกิน 800', () => {
    expect(computeImageMaxPx(16)).toBe(378)
    for (const l of PHOTO_SHEET_LAYOUTS) expect(computeImageMaxPx(l.n)).toBeLessThanOrEqual(800)
  })
})
