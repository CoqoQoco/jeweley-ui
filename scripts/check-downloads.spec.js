// @vitest-environment node
import { createHash } from 'node:crypto'
import { describe, it, expect, vi } from 'vitest'
import { DOWNLOAD_ITEMS } from '../src/config/downloads-config.js'
import { checkItem, urlMatchesVersion, SHA256_RE } from './check-downloads.mjs'

const CONTENT = 'zip-content'
const HASH = createHash('sha256').update(CONTENT).digest('hex')

const item = (override = {}) => ({
  id: 'demo',
  version: 'v2.5',
  url: 'https://example.test/downloads/demo-v2.5.zip',
  sha256: HASH,
  ...override
})

const okFetch = () => vi.fn(async () => new Response(CONTENT))

describe('checkItem', () => {
  it('ผ่านเมื่อ hash ตรง (ไม่สนตัวพิมพ์เล็กใหญ่)', async () => {
    expect((await checkItem(item(), okFetch())).ok).toBe(true)
    expect((await checkItem(item({ sha256: HASH.toUpperCase() }), okFetch())).ok).toBe(true)
  })

  it('ไม่ผ่านเมื่อ hash ผิด และแสดงค่าคาดหวังกับค่าจริง', async () => {
    const wrong = '0'.repeat(64)
    const result = await checkItem(item({ sha256: wrong }), okFetch())
    expect(result.ok).toBe(false)
    expect(result.message).toContain(wrong)
    expect(result.message).toContain(HASH)
  })

  it.each([undefined, '', 'abc', 'g'.repeat(64)])('ไม่ผ่านเมื่อ sha256 เป็น %s', async (sha256) => {
    const fetchMock = okFetch()
    expect((await checkItem(item({ sha256 }), fetchMock)).ok).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('ไม่ผ่านเมื่อ HTTP 404', async () => {
    const result = await checkItem(item(), async () => new Response('', { status: 404 }))
    expect(result.ok).toBe(false)
    expect(result.message).toContain('404')
  })

  it('ไม่ผ่านเมื่อ network error', async () => {
    const result = await checkItem(item(), async () => {
      throw new TypeError('fetch failed')
    })
    expect(result.ok).toBe(false)
    expect(result.message).toContain('fetch failed')
  })

  it('ไม่ผ่านเมื่อ version ไม่ตรงกับชื่อไฟล์ใน url', async () => {
    expect((await checkItem(item({ version: 'v2.6' }), okFetch())).ok).toBe(false)
  })
})

describe('urlMatchesVersion', () => {
  it.each(['demo-v2.50.zip', 'demo-v2.5.1.zip', 'demo-v12.5.zip'])('%s ไม่ใช่ v2.5', (name) => {
    expect(urlMatchesVersion(`https://example.test/${name}`, 'v2.5')).toBe(false)
  })
})

describe('DOWNLOAD_ITEMS', () => {
  it.each(DOWNLOAD_ITEMS)('$id มี sha256 รูปแบบถูก และ url ตรง version', (entry) => {
    expect(entry.sha256).toMatch(SHA256_RE)
    expect(urlMatchesVersion(entry.url, entry.version)).toBe(true)
  })
})
