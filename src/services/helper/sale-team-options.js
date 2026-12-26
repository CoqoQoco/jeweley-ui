import { useUserApiStore } from '@/stores/modules/api/user/user-store.js'

// รายชื่อพนักงาน role Sale ไว้ให้เลือกในช่องผู้ขาย/ผู้ช่วยขาย (พิมพ์ชื่อเองก็ได้ ไม่บังคับเลือกจากลิสต์)
// User/SaleOptions กรองเฉพาะ active + role Sale มาให้แล้ว
export async function fetchSaleUserOptions() {
  try {
    const userApiStore = useUserApiStore()
    const res = await userApiStore.fetchSaleOptions()

    const list = Array.isArray(res) ? res : []
    return list
      .map((u) => {
        const firstName = (u.firstName || '').trim()
        const lastName = (u.lastName || '').trim()
        const fullName = `${firstName} ${lastName}`.trim()
        return { code: u.username, name: fullName || u.username }
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  } catch {
    return []
  }
}
