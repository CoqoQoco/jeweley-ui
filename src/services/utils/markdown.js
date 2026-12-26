import { Marked } from 'marked'
import DOMPurify from 'dompurify'

/**
 * markdown กลางของระบบ — ใช้คู่กับ MarkdownViewGeneric
 * whitelist เข้ม: ไม่มี script / style / iframe / form / img / on* · ลิงก์เฉพาะ http / https / mailto + สัมพัทธ์
 */
export const MARKDOWN_SANITIZE_CONFIG = Object.freeze({
  ALLOWED_TAGS: [
    'p', 'br', 'hr', 'strong', 'b', 'em', 'i', 'del', 's', 'code', 'pre', 'blockquote',
    'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'table', 'thead', 'tbody', 'tr', 'th', 'td', 'a'
  ],
  FORBID_TAGS: ['input', 'button', 'select', 'textarea', 'form', 'object', 'embed', 'link', 'meta', 'base', 'script', 'style', 'iframe'],
  ALLOWED_ATTR: ['href', 'title', 'align', 'colspan', 'rowspan', 'start'],
  ALLOW_DATA_ATTR: false,
  ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i
})

export const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

// HTML ดิบในข้อความแสดงเป็นตัวอักษรตามที่พิมพ์ — ข้อความ plain text เก่าที่มี <...> จะไม่หายไป
export const markdown = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    // checklist ยังเห็นเป็นข้อความ (input ถูก sanitizer ตัดทิ้ง)
    checkbox({ checked }) {
      return checked ? '[x] ' : '[ ] '
    },
    html(token) {
      const text = escapeHtml(token.text.replace(/\n+$/, ''))
      return token.block ? `<p>${text.replace(/\n/g, '<br>')}</p>` : text
    }
  }
})

export const sanitizeHtml = (html) => DOMPurify.sanitize(html, MARKDOWN_SANITIZE_CONFIG)

const FRONTMATTER_RE = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/

/** แยก properties (--- key: value ---) ออกจากเนื้อหา */
export function parseFrontmatter(text) {
  const trimmed = (text || '').trim()
  const match = trimmed.match(FRONTMATTER_RE)
  if (!match) return { properties: [], body: trimmed }

  const properties = []
  for (const line of match[1].split(/\r?\n/)) {
    const index = line.indexOf(':')
    if (index <= 0) continue
    const key = line.slice(0, index).trim()
    const value = line.slice(index + 1).trim()
    if (key && value) properties.push({ key, value })
  }
  // ไม่มีบรรทัด key: value เลย = เส้นคั่นธรรมดา ปล่อยเป็นเนื้อหา
  if (!properties.length) return { properties: [], body: trimmed }
  return { properties, body: trimmed.slice(match[0].length) }
}

/** ข้อความย่อบรรทัดเดียว (ตารางรายการ) — ตัดไวยากรณ์ markdown ออก */
export function stripMarkdown(text) {
  return parseFrontmatter(text)
    .body.replace(/^[ \t]*```.*$/gm, '')
    .replace(/^[ \t]*\|?[ \t]*:?-{3,}.*$/gm, '')
    .replace(/^[ \t]*>[ \t]*(\[!(?:warning|note|info)\][ \t]*)?/gim, '')
    .replace(/^[ \t]*#{1,6}[ \t]+/gm, '')
    .replace(/^[ \t]*(?:[-*+]|\d+\.)[ \t]+/gm, '')
    .replace(/!\[\[([^\]]+)\]\]/g, '$1')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__|~~)(.*?)\1/g, '$2')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/[ \t]*\|[ \t]*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
