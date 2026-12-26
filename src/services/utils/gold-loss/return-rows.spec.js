import { describe, it, expect } from 'vitest'
import {
  activeReturnRows,
  buildReturnRows,
  invalidReturnFields,
  negativeSizes,
  returnAmount,
  returnSizeOf,
  sortByReturnOrder,
  unpricedSizes
} from './return-rows.js'

const job = (gold, goldSize, goldLossPrice, extra = {}) => ({ gold, goldSize, goldLossPrice, ...extra })
const sizes = (rows) => rows.map((r) => r.goldSize)
const rowOf = (rows, size) => rows.find((r) => r.goldSize === size)

describe('buildReturnRows', () => {
  it('ไม่มีงานเลยก็มี 9K, 14K, 18K, Silver พร้อมราคาตั้งต้น', () => {
    const rows = buildReturnRows([])
    expect(sizes(rows)).toEqual(['9K', '14K', '18K', 'Silver'])
    expect(rows.map((r) => r.pricePerGram)).toEqual([1150, 1750, 2300, 40])
    expect(rows.every((r) => r.weight === 0 && r.countInCalc === true)).toBe(true)
  })

  it('ขนาดอื่นที่มีงานต่อท้าย ราคาที่ไม่มีเป็นช่องว่าง', () => {
    const rows = buildReturnRows([job('YG', '22K', 0), job('YG', '10K', 1300), job('YG', '18K', 2400)])
    expect(sizes(rows)).toEqual(['9K', '14K', '18K', 'Silver', '22K', '10K'])
    expect(rowOf(rows, '22K').pricePerGram).toBe('')
    expect(rowOf(rows, '10K').pricePerGram).toBe(1300)
  })

  it('เงินทุกรูปแบบรวมเป็นแถว Silver แถวเดียว', () => {
    const rows = buildReturnRows([job('SV', null, 45), job('SV', '925', 50), job('WG', 'silver', 55)])
    expect(sizes(rows)).toEqual(['9K', '14K', '18K', 'Silver'])
    expect(rowOf(rows, 'Silver').pricePerGram).toBe(45)
  })

  it('งานที่ไม่ใช่ SV และไม่มีขนาด ไม่สร้างแถว', () => {
    expect(returnSizeOf(job('YG', null, 10))).toBe(null)
    expect(sizes(buildReturnRows([job('YG', '', 10)]))).toHaveLength(4)
  })

  it('ใช้ราคาแรกที่ > 0 และใช้ wages เมื่อไม่มี goldLossPrice', () => {
    const rows = buildReturnRows([job('YG', '18K', 0), job('YG', '18K', 2500), job('YG', '14K', null, { wages: 1800 })])
    expect(rowOf(rows, '18K').pricePerGram).toBe(2500)
    expect(rowOf(rows, '14K').pricePerGram).toBe(1800)
  })

  it('คงค่าที่ผู้ใช้แก้ ส่วนราคาที่ไม่ได้แก้ตามงานชุดใหม่', () => {
    const edits = { '18K': { weight: '0.8' }, '14K': { pricePerGram: '1900', countInCalc: false } }
    const rows = buildReturnRows([job('YG', '18K', 2450), job('YG', '14K', 1750)], edits)
    expect(rowOf(rows, '18K')).toMatchObject({ weight: '0.8', pricePerGram: 2450 })
    expect(rowOf(rows, '14K')).toMatchObject({ pricePerGram: '1900', countInCalc: false })
  })
})

describe('ป้ายที่มาของราคา', () => {
  it('ติดเฉพาะราคาที่ระบบเติมจากค่าตั้งต้น และแยกว่าไม่มีงานหรืองานไม่มีราคา', () => {
    const rows = buildReturnRows([job('YG', '18K', 2400), job('YG', '14K', 0), job('YG', '22K', 0)])
    expect(rows.map((r) => [r.goldSize, r.priceNote])).toEqual([
      ['9K', 'noJob'],
      ['14K', 'noPrice'],
      ['18K', null],
      ['Silver', 'noJob'],
      ['22K', null]
    ])
  })

  it('ผู้ใช้แก้หรือล้างราคาแล้วป้ายหาย ค่าไม่ถูกเติมทับ ส่วนการแก้น้ำหนักไม่ลบป้าย', () => {
    const rows = buildReturnRows([], {
      '9K': { pricePerGram: '' },
      '14K': { pricePerGram: '1800' },
      '18K': { weight: '1' }
    })
    expect(rowOf(rows, '9K')).toMatchObject({ pricePerGram: '', priceNote: null })
    expect(rowOf(rows, '14K')).toMatchObject({ pricePerGram: '1800', priceNote: null })
    expect(rowOf(rows, '18K').priceNote).toBe('noJob')
  })
})

describe('ราคาจากงานทั้งช่วงวันที่', () => {
  it('ใช้งานที่เลือกได้ก่อน แล้วงานทั้งช่วง แล้วค่าตั้งต้น', () => {
    const rows = buildReturnRows(
      [job('YG', '18K', 2400), job('YG', '14K', 0)],
      {},
      [job('YG', '18K', 2350), job('YG', '14K', 1800), job('YG', '9K', 1200)]
    )
    expect(rows.map((r) => [r.goldSize, r.pricePerGram, r.priceNote])).toEqual([
      ['9K', 1200, null],
      ['14K', 1800, null],
      ['18K', 2400, null],
      ['Silver', 40, 'noJob']
    ])
  })

  it('งานทั้งช่วงมีขนาดนั้นแต่ไม่มีราคา บอกว่างานไม่มีราคา และไม่สร้างแถวขนาดพิเศษเพิ่ม', () => {
    const rows = buildReturnRows([], {}, [job('YG', '9K', 0), job('YG', '22K', 3000)])
    expect(sizes(rows)).toEqual(['9K', '14K', '18K', 'Silver'])
    expect(rowOf(rows, '9K')).toMatchObject({ pricePerGram: 1150, priceNote: 'noPrice' })
  })
})

describe('ลำดับสรุปและช่องที่ผิด', () => {
  it('เรียง 9K, 14K, 18K, เงิน แล้วขนาดอื่นตามลำดับเดิม', () => {
    const sorted = sortByReturnOrder(['22K', 'SILVER', '18K', '10K', '9K', '14K'].map((goldType) => ({ goldType })))
    expect(sorted.map((r) => r.goldType)).toEqual(['9K', '14K', '18K', 'SILVER', '22K', '10K'])
  })

  it('ระบุช่องที่ติดลบหรือราคาว่าง เรียงตามแถว', () => {
    expect(
      invalidReturnFields([
        { goldSize: '9K', weight: '1', pricePerGram: '', countInCalc: true },
        { goldSize: '14K', weight: '-1', pricePerGram: '-2', countInCalc: false },
        { goldSize: '18K', weight: '1', pricePerGram: '', countInCalc: false },
        { goldSize: 'Silver', weight: '1', pricePerGram: '-4', countInCalc: true }
      ])
    ).toEqual([
      { goldSize: '9K', field: 'pricePerGram' },
      { goldSize: '14K', field: 'weight' },
      { goldSize: '14K', field: 'pricePerGram' },
      { goldSize: 'Silver', field: 'pricePerGram' }
    ])
  })
})

describe('ยอดและการคัดแถว', () => {
  it('ช่องว่างนับเป็น 0 ไม่เป็น NaN และไม่ต่อ string', () => {
    expect(returnAmount({ weight: '', pricePerGram: 2300 })).toBe(0)
    expect(returnAmount({ weight: '2', pricePerGram: '' })).toBe(0)
    expect(returnAmount({ weight: '2', pricePerGram: '40.5' })).toBe(81)
  })

  it('เอาเฉพาะแถวที่มีน้ำหนัก หรือมีงานที่เลือกไว้ขนาดนั้น', () => {
    const rows = buildReturnRows([], { '9K': { weight: '1' }, '14K': { weight: '' } })
    expect(sizes(activeReturnRows(rows, [job('YG', '18K', 1)]))).toEqual(['9K', '18K'])
    expect(sizes(activeReturnRows(rows, [job('SV', null, 1)]))).toEqual(['9K', 'Silver'])
  })

  it('น้ำหนักติดลบในขนาดที่ไม่มีงานไม่ถูกตัดทิ้ง', () => {
    const rows = buildReturnRows([], { '9K': { weight: '-1' } })
    expect(sizes(activeReturnRows(rows, []))).toEqual(['9K'])
  })

  it('แจ้งแถวที่น้ำหนักหรือราคาติดลบ ทั้งที่เข้าคิดและไม่เข้าคิด', () => {
    expect(
      negativeSizes([
        { goldSize: '9K', weight: '-1', pricePerGram: 1150, countInCalc: true },
        { goldSize: '14K', weight: 0, pricePerGram: '-5', countInCalc: false },
        { goldSize: '18K', weight: -0.5, pricePerGram: 2300, countInCalc: false },
        { goldSize: 'Silver', weight: '', pricePerGram: '', countInCalc: true }
      ])
    ).toEqual(['9K', '14K', '18K'])
  })

  it('แจ้งเฉพาะแถวเข้าคิดที่มีน้ำหนักแต่ราคาว่างหรือ 0', () => {
    expect(
      unpricedSizes([
        { goldSize: '9K', weight: '1', pricePerGram: '', countInCalc: true },
        { goldSize: '14K', weight: 1, pricePerGram: '0', countInCalc: true },
        { goldSize: '18K', weight: 1, pricePerGram: '', countInCalc: false },
        { goldSize: 'Silver', weight: 0, pricePerGram: '', countInCalc: true }
      ])
    ).toEqual(['9K', '14K'])
  })
})
