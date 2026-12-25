import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/modules/authen/authen-store.js'
import { useDeviceStore } from '@/stores/modules/device/device-store.js'
import { PermissionService } from '@/services/permission/permission.js'

// Web routes (Desktop/Tablet)
import authenRoutes from './web/authen-routes.js'
import landingRoutes from './web/landing-route.js'
import publicRoutes from './web/public-routes.js'
import oauthRoutes from './web/oauth/oauth-routes.js'
import accountRoutes from './web/account/account-routes.js'
import { resolvePasswordGate, resolveAfterPasswordChange, CHANGE_PASSWORD_PATH } from './password-gate.js'
import { resolveMobileRedirect, shouldLookupMobileTwin, shouldSkipDeviceRedirect } from './device-redirect.js'

// Mobile routes
import mobileAuthenRoutes from './mobile/authen-routes.js'
import mobileLandingRoutes from './mobile/landing-route.js'

const routes = [
  ...landingRoutes,
  ...authenRoutes,
  ...mobileLandingRoutes,
  ...mobileAuthenRoutes,
  ...publicRoutes,
  ...oauthRoutes,
  ...accountRoutes
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

// Helper: Check route permission
const checkRoutePermission = (user, route) => {
  // อนุญาต dashboard และ user-account เสมอ (ทั้ง web และ mobile)
  const allowedRoutes = [
    'dashboard',
    'user-account',
    'mobile-dashboard',
    'mobile-profile',
    'oauth-authorize',
    'change-password',
    'ticket-create',
    'ticket-create-group',
    'ticket-my',
    'ticket-my-group'
  ]
  if (allowedRoutes.includes(route.name)) return true

  // ถ้าไม่มี user หรือไม่มี role ไม่อนุญาตให้เข้าถึง route อื่น
  if (!user?.role || user.role.length === 0) return false

  // ถ้าไม่มี permissions metadata ให้อนุญาต (เช่น mobile-specific features)
  if (!route.meta?.permissions) return true

  // เช็ค permissions — ใช้ permissions จาก API (fallback hardcode ใน PermissionService)
  const authStore = useAuthStore()
  const permissionService = new PermissionService(user, authStore.permissions)
  return permissionService.hasAnyPermission(route.meta.permissions)
}

// Navigation guard with device detection
router.beforeEach(async (to, from, next) => {
  // === 0. Public Page Bypass ===
  // หน้าสาธารณะ (/p/:token) ต้องเปิดได้ทั้งลูกค้าที่ไม่ได้ login และ staff ที่ login ค้างไว้ บนอุปกรณ์ใดก็ได้
  // จึงต้องข้าม device-redirect (มือถือ → /mobile/*), auth guard, และ "login แล้วเด้งไป dashboard" ทั้งหมดด้านล่าง
  const isPublicPage = to.matched.some((route) => route.meta?.publicPage)
  if (isPublicPage) return next()

  const authStore = useAuthStore()
  const deviceStore = useDeviceStore()
  const { isAuthenticated, user } = authStore

  // === 1. Device-based Auto-Redirect ===
  const shouldUseMobile = deviceStore.shouldUseMobileView
  const isWebRoute = !to.path.startsWith('/mobile')
  const isMobileRoute = to.path.startsWith('/mobile')

  // Mobile device พยายามเข้า web route → redirect to mobile (ถ้ามี mobile route)
  const mobileRedirect = resolveMobileRedirect({
    shouldUseMobile,
    to,
    mobileRouteExists:
      shouldUseMobile && isWebRoute && shouldLookupMobileTwin(to) && router.resolve(`/mobile${to.path}`).matched.length > 0
  })
  if (mobileRedirect) {
    return next({
      path: mobileRedirect.path,
      query: mobileRedirect.query // รักษา query parameters
    })
  }
  // ถ้าไม่มี mobile route ให้ไปหน้า dashboard (ยกเว้นหน้าที่ติด skipDeviceRedirect)
  if (shouldUseMobile && isWebRoute && to.name !== 'routes-login' && !shouldSkipDeviceRedirect(to)) {
    if (isAuthenticated) {
      return next('/mobile/dashboard')
    }
  }

  // Desktop/Tablet device พยายามเข้า mobile route → redirect to web
  if (!shouldUseMobile && isMobileRoute) {
    const webPath = to.path.replace('/mobile', '') || '/dashboard'
    return next({
      path: webPath,
      query: to.query // รักษา query parameters
    })
  }

  // === 2. Authentication Check ===
  const allPublicRoutes = [...landingRoutes, ...mobileLandingRoutes]
  const isPublicRoute = allPublicRoutes.some(
    (route) =>
      route.path === to.path ||
      (route.children && route.children.some((child) => child.path === to.path))
  )

  // ยังไม่ login และพยายามเข้า private route
  if (!isPublicRoute && !isAuthenticated) {
    return next({
      path: '/login',
      query: { redirect: to.fullPath }
    })
  }

  // Login แล้วพยายามเข้า public route → redirect to dashboard
  if (isPublicRoute && isAuthenticated) {
    const dashboardPath = shouldUseMobile ? '/mobile/dashboard' : '/dashboard'
    return next({ path: dashboardPath })
  }

  // ถูกบังคับเปลี่ยนรหัส → ไปได้หน้าเดียวจนกว่าจะเปลี่ยนสำเร็จ
  const passwordGate = isAuthenticated
    ? resolvePasswordGate({ mustChangePassword: authStore.mustChangePassword, to })
    : null
  if (passwordGate) return next(passwordGate)

  // === 3. User Profile Check ===
  // Login แล้วแต่ยังไม่มีข้อมูล user → fetch profile
  if (isAuthenticated && !user) {
    const wasForced = authStore.mustChangePassword
    try {
      await authStore.fetchUserProfile()

      // refresh หน้าเปลี่ยนรหัสแล้ว server บอกว่าไม่ต้องเปลี่ยนแล้ว → ไปปลายทางเดิม
      if (wasForced && !authStore.mustChangePassword && to.path === CHANGE_PASSWORD_PATH) {
        return next(resolveAfterPasswordChange(to.query.redirect))
      }
      const updatedUser = JSON.parse(localStorage.getItem('user-dk'))

      // เช็ค permission หลังจากได้ข้อมูล user
      if (!checkRoutePermission(updatedUser, to)) {
        const dashboardPath = shouldUseMobile ? '/mobile/dashboard' : '/dashboard'
        return next({ path: dashboardPath })
      }

      return next()
    } catch {
      // API ปฏิเสธเพราะยังไม่เปลี่ยนรหัส — ห้าม logout ให้ไปหน้าเปลี่ยนรหัสแทน
      if (authStore.mustChangePassword) {
        const gate = resolvePasswordGate({ mustChangePassword: true, to })
        return gate ? next(gate) : next()
      }
      authStore.logout()
      return next('/login')
    }
  }

  // === 4. Permission Check ===
  if (isAuthenticated && user && !checkRoutePermission(user, to)) {
    const dashboardPath = shouldUseMobile ? '/mobile/dashboard' : '/dashboard'
    return next({ path: dashboardPath })
  }

  return next()
})

// Handle errors
router.onError((error) => {
  const authStore = useAuthStore()
  if (error.message.includes('Authentication')) {
    authStore.logout()
    router.push('/login')
  }
})

export default router
