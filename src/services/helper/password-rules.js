// กฎรหัสผ่านฝั่งหน้าเว็บ — ต้องตรงกับ jewelry-api Jewelry.Service/Helper/PasswordValidator.cs
export const ALLOWED_SPECIAL_CHARS = '!@#$%^&*(),.?":{}|<>'

const chars = (password) => password.split('')
const isAllowedSpecial = (c) => ALLOWED_SPECIAL_CHARS.includes(c)

// ค่าของเลข Unicode ทุกภาษา (เทียบ char.GetNumericValue) — ชุดเลขแต่ละภาษาเรียง 0-9 ต่อกัน
const digitValue = (c) => {
  let code = c.charCodeAt(0)
  let offset = 0
  while (/\p{Nd}/u.test(String.fromCharCode(--code))) offset++
  return offset % 10
}

const hasSequentialNumbers = (password) => {
  for (let i = 0; i < password.length - 2; i++) {
    const triple = password.slice(i, i + 3)
    if (!/^\p{Nd}{3}$/u.test(triple)) continue
    const [a, b, c] = chars(triple).map(digitValue)
    if ((b === a + 1 && c === b + 1) || (b === a - 1 && c === b - 1)) return true
  }
  return false
}

// onlyWhenFailed = แสดงในรายการเฉพาะตอนไม่ผ่าน
const RULES = [
  { key: 'length', test: (p) => p.length >= 8 && p.length <= 20 },
  { key: 'upper', test: (p) => /\p{Lu}/u.test(p) },
  { key: 'lower', test: (p) => /\p{Ll}/u.test(p) },
  { key: 'digit', test: (p) => /\p{Nd}/u.test(p) },
  { key: 'special', test: (p) => chars(p).some(isAllowedSpecial) },
  { key: 'unique', test: (p) => new Set(chars(p)).size >= 4 },
  { key: 'repeat', test: (p) => !/(.)\1{2}/.test(p) },
  { key: 'sequence', test: (p) => !hasSequentialNumbers(p) },
  {
    key: 'allowedChars',
    onlyWhenFailed: true,
    test: (p) => chars(p).every((c) => /[\p{L}\p{Nd}]/u.test(c) || isAllowedSpecial(c))
  }
]

export function checkPassword(password = '') {
  return RULES.map(({ key, test, onlyWhenFailed = false }) => ({
    key,
    onlyWhenFailed,
    isValid: test(password)
  }))
}

export function isPasswordValid(password = '') {
  return checkPassword(password).every((check) => check.isValid)
}
