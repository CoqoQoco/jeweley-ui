export const CHANGE_PASSWORD_PATH = '/change-password'

// ปลายทางที่พากลับหลังเปลี่ยนรหัส — รับเฉพาะ path ภายในแอปที่ไม่ใช่หน้า login / หน้าเปลี่ยนรหัสเอง
const isReturnable = (path) =>
  typeof path === 'string' &&
  path.startsWith('/') &&
  !path.startsWith('//') &&
  path !== '/' &&
  !path.startsWith('/login') &&
  !path.startsWith(CHANGE_PASSWORD_PATH)

export function buildChangePasswordLocation(fullPath) {
  if (!isReturnable(fullPath)) return { path: CHANGE_PASSWORD_PATH }
  return { path: CHANGE_PASSWORD_PATH, query: { redirect: fullPath } }
}

export function resolveAfterPasswordChange(redirect) {
  return isReturnable(redirect) ? redirect : '/dashboard'
}

// คืน location ที่ต้องเด้งไป หรือ null เมื่อปล่อยผ่าน
export function resolvePasswordGate({ mustChangePassword, to }) {
  if (!mustChangePassword) return null
  if (to.path === CHANGE_PASSWORD_PATH || to.path === '/login') return null
  return buildChangePasswordLocation(to.fullPath)
}
