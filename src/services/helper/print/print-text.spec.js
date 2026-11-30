import { describe, it, expect } from 'vitest'
import { visualLength, estimateTextWidthInch, wrapTextByVisualWidth, wrapText } from './print-text.js'

const MARK = /[ัิ-ฺ็-๎]/

describe('visualLength', () => {
  it('excludes Thai combining marks', () => {
    expect(visualLength('กิน')).toBe(2)
    expect(visualLength('น้ำ')).toBe(2)
    expect(visualLength('abc')).toBe(3)
    expect(visualLength('')).toBe(0)
  })
})

describe('estimateTextWidthInch', () => {
  it('scales with font size', () => {
    expect(estimateTextWidthInch('a'.repeat(21), 12)).toBeCloseTo(2)
    expect(estimateTextWidthInch('a'.repeat(21), 6)).toBeCloseTo(1)
  })
})

describe('wrapTextByVisualWidth', () => {
  it('word-wraps by visual length', () => {
    expect(wrapTextByVisualWidth('aaaa bbbb cccc', 9)).toEqual(['aaaa bbbb', 'cccc'])
  })

  it('splits on newlines first and slices to maxLines', () => {
    expect(wrapTextByVisualWidth('a\nb\nc', 10, 2)).toEqual(['a', 'b'])
  })

  it('counts Thai marks as zero width when fitting', () => {
    expect(wrapTextByVisualWidth('น้ำ น้ำ', 5)).toEqual(['น้ำ น้ำ'])
  })

  it('never starts a line with a combining mark when breaking a long word', () => {
    const word = 'พิพิธภัณฑ์สถานแห่งชาติกรุงเทพมหานครอมรรัตนโกสินทร์'.repeat(3)
    for (let max = 2; max < 12; max++) {
      const lines = wrapTextByVisualWidth(word, max)
      expect(lines.join('')).toBe(word)
      lines.forEach(l => {
        expect(MARK.test(l[0])).toBe(false)
        expect(visualLength(l)).toBeLessThanOrEqual(max)
      })
    }
  })

  it('leaves wrapText untouched', () => {
    expect(wrapText('aaaa bbbb cccc', 9)).toEqual(['aaaa bbbb', 'cccc'])
  })
})
