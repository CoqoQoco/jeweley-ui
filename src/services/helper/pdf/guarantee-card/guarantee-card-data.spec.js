import { describe, it, expect } from 'vitest'
import { parseGuaranteeLogs } from './guarantee-card-data.js'

describe('parseGuaranteeLogs mode', () => {
  it('log ใหม่ mode=card, log เก่าไม่มี mode = a4', () => {
    const logs = [
      { paperType: 'guarantee-card', printedAt: '2026-01-02', data: JSON.stringify({ mode: 'card', count: 1 }) },
      { paperType: 'guarantee-card', printedAt: '2026-01-01', data: JSON.stringify({ count: 2 }) }
    ]
    const entries = parseGuaranteeLogs(logs)
    expect(entries.map((e) => e.mode)).toEqual(['a4', 'card'])
  })

  it('log mode=card-pdf ต้องคง card-pdf ไม่ถูกแปลงเป็น a4', () => {
    const logs = [{ paperType: 'guarantee-card', printedAt: '2026-01-01', data: JSON.stringify({ mode: 'card-pdf' }) }]
    expect(parseGuaranteeLogs(logs)[0].mode).toBe('card-pdf')
  })
})

describe('buildGuaranteeCardsFromItems goodsSpecify style', () => {
  const items = [{ productNameEn: '9K RING YG DI', qty: 1, materials: [] }]

  it('ค่าเริ่มต้น = short + เก็บ raw ไว้ในการ์ด', async () => {
    const { buildGuaranteeCardsFromItems } = await import('./guarantee-card-data.js')
    const [card] = buildGuaranteeCardsFromItems(items)
    expect(card.goodsSpecify).toBe('9K Yellow Gold Ring')
    expect(card.goodsSpecifyRaw).toBe('9K RING YG DI')
    expect(card.goodsSpecifyDirty).toBe(false)
  })

  it('style raw/withGems', async () => {
    const { buildGuaranteeCardsFromItems } = await import('./guarantee-card-data.js')
    expect(buildGuaranteeCardsFromItems(items, { style: 'raw' })[0].goodsSpecify).toBe('9K RING YG DI')
    expect(buildGuaranteeCardsFromItems(items, { style: 'withGems' })[0].goodsSpecify).toBe(
      '9K Yellow Gold Ring with Diamond'
    )
  })
})
