import { describe, it, expect } from 'vitest'
import { expandGoodsSpecify } from './goods-specify-expand.js'

const golds = [
  { code: 'YG', nameEn: 'Yellow Gold' },
  { code: 'WG', nameEn: 'White Gold' },
  { code: 'PG', nameEn: 'Pink Gold' },
  { code: 'MG', nameEn: 'White/Pink Gold' },
  { code: 'NG', nameEn: 'Yellow/Pink Gold' },
  { code: 'SV', nameEn: 'Silver' }
]
const gems = [
  { code: 'DI', nameEn: 'Diamond' },
  { code: 'RU', nameEn: 'Ruby' },
  { code: 'SA', nameEn: 'Sapphire' },
  { code: 'EM', nameEn: 'Emerald' },
  { code: 'YS', nameEn: 'Yellow Sapphire' },
  { code: 'MS', nameEn: 'Moon Stone' },
  { code: 'RU(SO)', nameEn: 'Songea Ruby' },
  { code: 'PT', nameEn: 'PINK TOURMALINE' },
  { code: 'NOP', nameEn: 'พลอยนพเก้า' }
]

const SAMPLES = [
  ['9K RING YG DI', '9K Yellow Gold Ring', '9K Yellow Gold Ring with Diamond'],
  ['18K RING WG D/RU', '18K White Gold Ring', '18K White Gold Ring with Diamond & Ruby'],
  [
    '18K NECKLACE WG D/RU/SA/EM/YS',
    '18K White Gold Necklace',
    '18K White Gold Necklace with Diamond, Ruby, Sapphire, Emerald & Yellow Sapphire'
  ],
  [
    '18K NECKLACE YG D/R/S/E/MIX',
    '18K Yellow Gold Necklace',
    '18K Yellow Gold Necklace with Diamond, Ruby, Sapphire, Emerald & Mixed Stones'
  ],
  [
    '18K PENDANT WG D/R/S/MS/MIX',
    '18K White Gold Pendant',
    '18K White Gold Pendant with Diamond, Ruby, Sapphire, Moon Stone & Mixed Stones'
  ],
  [
    '18K BRACELET YG D/RU/White pearl',
    '18K Yellow Gold Bracelet',
    '18K Yellow Gold Bracelet with Diamond, Ruby & White Pearl'
  ],
  ['18K EARRING WG D/YS (NET)', '18K White Gold Earring', '18K White Gold Earring with Diamond & Yellow Sapphire'],
  ['18K EPENDANT D/R(SO)', '18K Earring & Pendant Set', '18K Earring & Pendant Set with Diamond & Songea Ruby'],
  ['18K PENDANT WG D/R (SO)', '18K White Gold Pendant', '18K White Gold Pendant with Diamond & Songea Ruby'],
  ['18K BRACELET YG FANCY', '18K Yellow Gold Bracelet Fancy', '18K Yellow Gold Bracelet Fancy'],
  ['18K BRACELET FANCY', '18K Bracelet Fancy', '18K Bracelet Fancy']
]

describe('expandGoodsSpecify', () => {
  SAMPLES.forEach(([raw, short, withGems]) => {
    it(`${raw}`, () => {
      expect(expandGoodsSpecify(raw, { style: 'short', gems, golds })).toBe(short)
      expect(expandGoodsSpecify(raw, { style: 'withGems', gems, golds })).toBe(withGems)
      expect(expandGoodsSpecify(raw, { style: 'raw', gems, golds })).toBe(raw)
    })
  })

  it('master ว่าง → ใช้ fallback ในโค้ด', () => {
    expect(expandGoodsSpecify('18K RING WG D/RU', { style: 'withGems' })).toBe(
      '18K White Gold Ring with Diamond & Ruby'
    )
    expect(expandGoodsSpecify('18K PENDANT WG D/R(SO)', { style: 'withGems' })).toBe(
      '18K White Gold Pendant with Diamond & Ruby'
    )
  })

  it('nameEn ใน master เป็นไทย/มี 9K → ข้ามไปใช้ fallback/โค้ด', () => {
    const badGolds = [{ code: 'YG', nameEn: '9K ทองเหลือง' }]
    expect(expandGoodsSpecify('9K RING YG', { golds: badGolds })).toBe('9K Yellow Gold Ring')
    expect(expandGoodsSpecify('18K RING WG NOP', { style: 'withGems', gems })).toBe('18K White Gold Ring with NOP')
  })

  it('Title Case จาก master และ dedupe', () => {
    expect(expandGoodsSpecify('18K RING WG PT/PT', { style: 'withGems', gems })).toBe(
      '18K White Gold Ring with Pink Tourmaline'
    )
  })

  it('ไม่รู้จักอะไรเลย/ว่าง → คืนต้นฉบับ', () => {
    expect(expandGoodsSpecify('Custom piece', {})).toBe('Custom piece')
    expect(expandGoodsSpecify('', {})).toBe('')
    expect(expandGoodsSpecify(null, {})).toBe('')
  })
})
