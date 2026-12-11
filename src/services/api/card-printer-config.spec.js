import { describe, it, expect, beforeEach } from 'vitest'
import {
  GUARANTEE_OUTPUT_MODES,
  getGuaranteeOutputMode,
  setGuaranteeOutputMode
} from './card-printer-config.js'

describe('guarantee output mode config', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('ค่าเริ่มต้น = card-pdf', () => {
    expect(getGuaranteeOutputMode()).toBe('card-pdf')
  })

  it('บันทึกและอ่าน card / card-pdf ได้', () => {
    setGuaranteeOutputMode(GUARANTEE_OUTPUT_MODES.CARD_PDF)
    expect(getGuaranteeOutputMode()).toBe('card-pdf')
    setGuaranteeOutputMode(GUARANTEE_OUTPUT_MODES.CARD)
    expect(getGuaranteeOutputMode()).toBe('card')
  })

  it('ค่าที่ไม่รู้จักหรือ a4 เดิมที่เก็บไว้ → card-pdf', () => {
    setGuaranteeOutputMode('xyz')
    expect(getGuaranteeOutputMode()).toBe('card-pdf')
    setGuaranteeOutputMode('a4')
    expect(getGuaranteeOutputMode()).toBe('card-pdf')
  })
})
