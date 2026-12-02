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
})
