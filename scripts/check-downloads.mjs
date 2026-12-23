// โหลดไฟล์จริงของทุกรายการใน downloads-config.js แล้วเทียบ SHA-256 กับค่าที่ประกาศบนเว็บ
// ใช้: npm run check:downloads  (exit 1 เมื่อมีรายการไม่ผ่าน)
// ต้องใช้ Node ขั้นต่ำ 20.19 / 22.7: downloads-config.js เป็น ESM ใน package ที่ไม่มี "type": "module"
// จึงพึ่ง ESM syntax detection ของ Node
import { createHash } from 'node:crypto'
import process from 'node:process'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOWNLOAD_ITEMS } from '../src/config/downloads-config.js'

export const SHA256_RE = /^[0-9a-f]{64}$/i

export function urlMatchesVersion(url, version) {
  if (!url || !version) return false
  const fileName = url.split(/[?#]/)[0].split('/').pop()
  const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // กัน v2.5 ไปตรงกับ v2.50 หรือ v2.5.1
  return new RegExp(`(^|[^0-9a-z])${escaped}(?!\\.?[0-9])`, 'i').test(fileName)
}

export async function checkItem(item, fetchImpl = fetch) {
  const label = `${item.id} ${item.version}`
  const fail = (reason) => ({ ok: false, message: `ไม่ผ่าน: ${label}: ${reason}` })

  if (!SHA256_RE.test(item.sha256 ?? '')) {
    return fail(`ไม่มี sha256 หรือรูปแบบผิด (ต้องเป็น hex 64 ตัว) ค่าใน config: ${item.sha256}`)
  }
  if (!urlMatchesVersion(item.url, item.version)) {
    return fail(`ชื่อไฟล์ใน url ไม่มีเลขเวอร์ชันตรงกับ version (${item.version}): ${item.url}`)
  }

  const hash = createHash('sha256')
  try {
    const response = await fetchImpl(item.url)
    if (!response.ok) return fail(`ดาวน์โหลดไม่สำเร็จ HTTP ${response.status}: ${item.url}`)
    for await (const chunk of response.body) hash.update(chunk)
  } catch (error) {
    const cause = error.cause?.message ? ` (${error.cause.message})` : ''
    return fail(`เชื่อมต่อหรือดาวน์โหลดผิดพลาด: ${error.message}${cause}`)
  }

  const expected = item.sha256.toLowerCase()
  const actual = hash.digest('hex')
  if (actual !== expected) {
    return fail(`SHA-256 ไม่ตรง\n  ค่าคาดหวัง: ${expected}\n  ค่าจริง:     ${actual}`)
  }
  return { ok: true, message: `ผ่าน: ${label}: SHA-256 ตรง ${actual}` }
}

async function main() {
  let failed = DOWNLOAD_ITEMS.length === 0
  if (failed) console.error('ไม่ผ่าน: ไม่มีรายการใน DOWNLOAD_ITEMS')

  for (const item of DOWNLOAD_ITEMS) {
    const result = await checkItem(item)
    if (result.ok) console.log(result.message)
    else console.error(result.message)
    failed ||= !result.ok
  }
  process.exitCode = failed ? 1 : 0
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main()
}
