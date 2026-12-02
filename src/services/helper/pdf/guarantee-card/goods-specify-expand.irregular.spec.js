import { describe, it, expect } from 'vitest'
import raw from './prod-names-irregular.fixture.txt?raw'
import { expandGoodsSpecify } from './goods-specify-expand.js'

const names = raw.split('\n').filter((l) => l.trim() !== '')

describe('expandGoodsSpecify prod irregular names', () => {
  it('ทุกบรรทัด: ไม่ throw, ไม่มีช่องว่างซ้อน/หัวท้าย, คืนค่าไม่ว่าง', () => {
    names.forEach((name) => {
      ;['short', 'withGems'].forEach((style) => {
        const out = expandGoodsSpecify(name, { style })
        expect(out, name).not.toBe('')
        expect(out, name).toBe(out.trim().replace(/\s+/g, ' '))
      })
    })
  })

  it('ชื่อที่เดาไม่ได้ → คืนต้นฉบับ (เว้นวรรคปกติ)', () => {
    ;['18K EARRING EG D/EM', '18K EARRING YL D/R/S/E/Y', '18K RING WL D/SA', '9K PENDANT UG D/BT'].forEach((n) => {
      expect(expandGoodsSpecify(n, { style: 'withGems' })).toBe(n)
      expect(expandGoodsSpecify(n, { style: 'short' })).toBe(n)
    })
  })

  const expected = {
    '18 K RING YG D': ['18K Yellow Gold Ring', '18K Yellow Gold Ring with Diamond'],
    '18K BRACELETYG D/RU': ['18K Yellow Gold Bracelet', '18K Yellow Gold Bracelet with Diamond & Ruby'],
    '18K  EARRINGN YG D/SA': ['18K Yellow Gold Earring', '18K Yellow Gold Earring with Diamond & Sapphire'],
    '18K NECKLACT WG R/S/E/YS': ['18K White Gold Necklace', '18K White Gold Necklace with Ruby, Sapphire, Emerald & Yellow Sapphire'],
    '18K RING WG WG S': ['18K White Gold Ring', '18K White Gold Ring with Sapphire'],
    '9K PENDANT YG/PG DI': ['9K Yellow & Pink Gold Pendant', '9K Yellow & Pink Gold Pendant with Diamond'],
    '18K EARRING WG /YS': ['18K White Gold Earring', '18K White Gold Earring with Yellow Sapphire'],
    '18K STUD EARRING WG D/SA': ['18K White Gold Stud Earring', '18K White Gold Stud Earring with Diamond & Sapphire'],
    '18K BRACELET D R/S/E': ['18K Bracelet', '18K Bracelet with Diamond, Ruby, Sapphire & Emerald'],
    '18K RING WG D/SA (Cyl)': ['18K White Gold Ring', '18K White Gold Ring with Diamond & Ceylon Sapphire'],
    '18K RING D/RU(SO)': ['18K Ring', '18K Ring with Diamond & Ruby'],
    '18K BRACELET WG DIA/SA': ['18K White Gold Bracelet', '18K White Gold Bracelet with Diamond & Sapphire'],
    '18K NECKLACE WG A/B/C/G': ['18K White Gold Necklace', '18K White Gold Necklace with A, B, C & G'],
    '9K RING D/Moon Stone': ['9K Ring', '9K Ring with Diamond & Moon Stone'],
    '18K BRACELET WG D/E/S/E': ['18K White Gold Bracelet', '18K White Gold Bracelet with Diamond, Emerald & Sapphire'],
    '18K CHAIN': ['18K Chain', '18K Chain']
  }
  Object.entries(expected).forEach(([name, [short, withGems]]) => {
    it(name, () => {
      expect(expandGoodsSpecify(name, { style: 'short' })).toBe(short)
      expect(expandGoodsSpecify(name, { style: 'withGems' })).toBe(withGems)
    })
  })
})
