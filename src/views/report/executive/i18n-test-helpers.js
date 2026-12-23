// i18n-test-helpers.js — ใช้ในเทสเท่านั้น: te() ของ vue-i18n 11 เป็น true เฉพาะ key ที่เป็นข้อความ แต่ config อ้าง key ที่เป็นกลุ่มด้วย (i18nPrefix)
export function hasMessageOrGroup(i18n, key, locale) {
  if (i18n.global.te(key, locale)) return true
  const group = key
    .split('.')
    .reduce((node, part) => node?.[part], i18n.global.getLocaleMessage(locale))
  return typeof group === 'object' && group !== null && Object.keys(group).length > 0
}
