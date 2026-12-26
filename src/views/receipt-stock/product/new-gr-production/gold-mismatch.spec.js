import { describe, it, expect } from 'vitest'
import {
  evaluateGoldRow,
  formatGoldResult,
  parseNameColors,
  parseNameKarats
} from './gold-mismatch.js'

const masterGold = [
  { code: 'WG', nameEn: 'White Gold', nameTh: 'ทองขาว' },
  { code: 'YG', nameEn: 'Yellow Gold', nameTh: 'ทองเหลือง' },
  { code: 'PG', nameEn: 'Pink Gold', nameTh: 'ทองชมพู' },
  { code: 'MG', nameEn: 'White/Pink Gold', nameTh: 'ทองขาว/ชมพู' },
  { code: 'NG', nameEn: 'Yellow/Pink Gold', nameTh: 'ทองเหลือง/ชมพู' },
  { code: 'SV', nameEn: 'Silver', nameTh: 'เงิน' }
]

const gold = (...codes) => codes.map((typeCode) => ({ type: 'Gold', typeCode }))

const evaluate = (row = {}, extra = {}) =>
  evaluateGoldRow({
    row: { productNameEN: 'RING DIAMOND WG 18K', materials: gold('WG'), ...row },
    planType: 'White Gold',
    planGoldSize: '18K',
    masterGold,
    ...extra
  })

const codes = (result) => result.warnings.map((w) => w.code)

describe('parseName', () => {
  it('จับสีและ % แบบทั้งคำ', () => {
    expect(parseNameColors(['Ring white gold'])).toEqual([0])
    expect(parseNameColors(['แหวนYG'])).toEqual([1])
    expect(parseNameColors(['WG/PG ring'])).toEqual([0, 2])
    expect(parseNameColors(['White/Pink Gold ring'])).toEqual([0, 2])
    expect(parseNameColors(['RG ring', 'Rose Gold ring'])).toEqual([])
    expect(parseNameKarats(['Ring 9k / 14K'])).toEqual(['9K', '14K'])
    expect(parseNameKarats(['18K-WG'])).toEqual(['18K'])
    expect(parseNameColors(['18K-WG'])).toEqual([0])
  })

  it('ไม่จับส่วนของรหัสสินค้าหรือคำอื่น', () => {
    expect(parseNameColors(['SWG ring', 'MD-WG-205', 'YG205', 'PG_1'])).toEqual([])
    expect(parseNameKarats(['DK90K010', '19K', '218K', 'AB9KX'])).toEqual([])
  })
})

describe('evaluateGoldRow', () => {
  it('ข้อมูลตรงกัน -> ไม่มีอะไร', () => {
    expect(evaluate()).toEqual({ warnings: [], consequences: [], info: null })
  })

  it('a: % ในชื่อไม่ตรงใบงาน', () => {
    const result = evaluate({ productNameEN: 'RING WG 9K' })
    expect(codes(result)).toEqual(['nameSize'])
    expect(result.consequences).toEqual([{ code: 'savedSize', size: '18K' }])
  })

  it('ชื่อมีหลาย %/หลายสี และหนึ่งในนั้นตรง -> ไม่เตือน', () => {
    expect(evaluate({ productNameEN: 'RING WG/YG 9K 18K' }).warnings).toEqual([])
  })

  it('ชื่อไม่มีข้อมูลสี/% -> ไม่เตือน', () => {
    expect(evaluate({ productNameEN: 'RING DIAMOND' }).warnings).toEqual([])
  })

  it('b: สีในชื่อไม่ตรงกับสีของวัตถุดิบ', () => {
    const result = evaluate({ productNameEN: 'RING YG 18K' })
    expect(codes(result)).toEqual(['nameColor'])
    expect(result.warnings[0].source).toBe('material')
    expect(result.info).toBeNull()
  })

  it('c: ไม่เลือกรหัสทอง -> ใช้สีใบงาน', () => {
    const result = evaluate({ materials: [{ type: 'Gold', typeCode: ' ' }] })
    expect(codes(result)).toEqual(['noGold'])
    expect(result.consequences[0]).toMatchObject({ code: 'savedColor', source: 'plan' })
  })

  it('d: หลายรหัส + ชื่อเป็นคนละสีกับใบงาน -> เตือนทั้งสองข้อ', () => {
    const result = evaluate({ productNameEN: 'RING YG', materials: gold('WG', 'YG') })
    expect(codes(result)).toEqual(['nameColor', 'multiGold'])
    expect(result.warnings[0].source).toBe('plan')
  })

  it('รหัสซ้ำต่างตัวพิมพ์นับเป็นรหัสเดียว', () => {
    expect(evaluate({ materials: gold('WG', ' wg ') }).warnings).toEqual([])
  })

  it('รหัสไม่รู้จัก/เป็นเงิน/inactive -> เตือน และบอกว่าจะบันทึกเป็นสีใบงาน', () => {
    const inactive = masterGold.map((g) => (g.code === 'YG' ? { ...g, isActive: false } : g))
    for (const [code, extra] of [['ZZ'], ['SV'], ['YG', { masterGold: inactive }]]) {
      const result = evaluate({ materials: gold(code) }, extra)
      expect(codes(result)).toEqual(['invalidGold'])
      expect(result.consequences[0]).toMatchObject({ code: 'savedColor', source: 'plan' })
      expect(result.info).toBeNull()
    }
    expect(evaluate({}, { masterGold: [] }).warnings).toEqual([])
  })

  it('สีผสม: ชื่อมีสีใดสีหนึ่งในส่วนผสมถือว่าตรง', () => {
    const run = (productNameEN, code) => evaluate({ productNameEN, materials: gold(code) })
    expect(run('RING PG', 'MG').warnings).toEqual([])
    expect(run('RING WG', 'MG').warnings).toEqual([])
    expect(run('RING YG', 'NG').warnings).toEqual([])
    expect(codes(run('RING YG', 'MG'))).toEqual(['nameColor'])
    expect(run('RING WG/PG', 'WG').warnings).toEqual([])
  })

  it('f: SKU เดิมสี/% ต่าง -> เตือน และไม่บอกว่าจะบันทึกเป็นค่าที่ขัดกับ SKU', () => {
    const sku = { productionType: 'Yellow Gold', productionTypeSize: '9K' }
    const result = evaluate(
      { productNumber: 'RG-1', productNameEN: 'RING 14K', materials: [] },
      { sku }
    )
    expect(codes(result)).toEqual(['nameSize', 'noGold', 'skuExists'])
    expect(result.consequences.map((c) => c.code)).toEqual(['skuKeeps'])

    const info = evaluate({ productNameEN: 'RING', materials: gold('PG') }, { sku })
    expect(codes(info)).toEqual(['skuExists'])
    expect(info.info).toBeNull()
  })

  it('f: SKU ตรงกัน, เติมล็อต, ใบเงิน -> ไม่เตือน', () => {
    const same = { productionType: 'White Gold', productionTypeSize: '18K' }
    const other = { productionType: 'Yellow Gold', productionTypeSize: '9K' }
    expect(evaluate({}, { sku: same }).warnings).toEqual([])
    expect(evaluate({ topUpStockNumber: 'L1' }, { sku: other }).warnings).toEqual([])
    expect(evaluate({}, { sku: other, planType: 'Silver' }).warnings).toEqual([])
  })

  it('f: SKU ไม่ระบุสี/% -> เตือน และไม่บอกว่าจะบันทึกเป็น', () => {
    for (const sku of [
      { productionType: '', productionTypeSize: '18K' },
      { productionType: 'White Gold', productionTypeSize: null }
    ]) {
      expect(codes(evaluate({}, { sku }))).toEqual(['skuMissing'])
    }
    const result = evaluate(
      { productNameEN: 'RING 9K', materials: [] },
      { sku: { productionType: null, productionTypeSize: '' } }
    )
    expect(codes(result)).toEqual(['nameSize', 'noGold', 'skuMissing'])
    expect(result.consequences.map((c) => c.code)).toEqual(['skuMissingKeeps'])
  })

  it('f: % ที่ไม่ใช่รูปแบบ K เทียบจากค่าดิบ', () => {
    for (const size of ['Silver', 'N/A', '925']) {
      const result = evaluate(
        {},
        { sku: { productionType: 'White Gold', productionTypeSize: size } }
      )
      expect(codes(result)).toEqual(['skuExists'])
      expect(result.warnings[0]).toMatchObject({ size, receivedSize: '18K' })
    }
    expect(
      evaluate({}, { sku: { productionType: 'WG', productionTypeSize: '18' } }).warnings
    ).toEqual([])
  })

  it('master ยังไม่โหลด -> ข้ามการตรวจสีทั้งหมด แต่ยังตรวจ %', () => {
    const row = { productNameEN: 'RING YG 9K', materials: [] }
    const sku = { productionType: 'Yellow Gold', productionTypeSize: '14K' }
    const result = evaluate(row, { masterGold: [], sku })
    expect(codes(result)).toEqual(['nameSize', 'skuExists'])
    expect(result.consequences.map((c) => c.code)).toEqual(['skuKeeps'])
    expect(result.info).toBeNull()
  })
})

describe('formatGoldResult', () => {
  it('แทนชื่อสีตามภาษาและแหล่งที่มา', () => {
    const t = (key, params) => `${key.split('.').pop()}|${JSON.stringify(params)}`
    const result = evaluate({ productNameEN: 'RING YG 18K' })
    const th = formatGoldResult(t, 'th', result).warnings[0]
    expect(th).toContain('"nameColor":"ทองเหลือง"')
    expect(th).toContain('"color":"ทองขาว"')
    expect(formatGoldResult(t, 'en', result).warnings[0]).toContain('"color":"White Gold"')
  })
})
