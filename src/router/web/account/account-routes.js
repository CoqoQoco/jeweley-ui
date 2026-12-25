// หน้าตั้งรหัสผ่านใหม่ — standalone ไม่ครอบ Layout (ไม่มีเมนู) ใช้ path เดียวทั้ง desktop และมือถือ
const routes = [
  {
    path: '/change-password',
    name: 'change-password',
    component: () => import('@/views/change-password/index-view.vue'),
    meta: {
      skipDeviceRedirect: true,
      returnAfterLogin: true
    }
  }
]

export default routes
