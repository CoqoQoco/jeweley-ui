import axios from 'axios'
import get from 'lodash/get'
import swAlert from '@/services/alert/sweetAlerts.js'
import { useLoadingStore } from '@/stores/modules/master/loading-store.js'
import { useAuthStore } from '@/stores/modules/authen/authen-store.js'
import router from '@/router'
import { buildLoginLocation } from '@/router/device-redirect.js'
import { buildChangePasswordLocation, CHANGE_PASSWORD_PATH } from '@/router/password-gate.js'

// Load API URLs from environment variables
const jewelryUrl = import.meta.env.VITE_JEWELRY_API_URL || 'https://localhost:7001/'
const ZebraPrinterUrl = import.meta.env.VITE_PRINTER_API_URL || 'http://localhost:7003/'
const apiTimeout = parseInt(import.meta.env.VITE_API_TIMEOUT) || 100000
const maxLoadingTime = parseInt(import.meta.env.VITE_MAX_LOADING_TIME) || 10000

// Loading state management
const loadingManager = {
  timeoutId: null,
  maxLoadingTime: maxLoadingTime, // Use value from environment variables

  showLoading() {
    const loadingStore = useLoadingStore()
    loadingStore.showLoading()

    // Set timeout to force hide loading after maxLoadingTime
    this.timeoutId = setTimeout(() => {
      this.hideLoading()
    }, this.maxLoadingTime)
  },

  hideLoading() {
    const loadingStore = useLoadingStore()
    loadingStore.hideLoading()

    // Clear timeout if exists
    if (this.timeoutId) {
      clearTimeout(this.timeoutId)
      this.timeoutId = null
    }
  },

  // Force reset loading state
  resetLoading() {
    this.hideLoading()
    activeRequests.clear()
  }
}

// Create cancel token source
const createCancelToken = () => {
  return axios.CancelToken.source()
}

const getTokenInfo = () => {
  const token = localStorage.getItem('token-dk')
  return token
}

// Axios instance for jewelry API
const axiosInstance = axios.create({
  baseURL: jewelryUrl,
  timeout: apiTimeout
})

// Axios instance for printer API
const printerAxiosInstance = axios.create({
  baseURL: ZebraPrinterUrl,
  timeout: apiTimeout
})

// Request tracking
let activeRequests = new Set()

const redirectToChangePassword = () => {
  const current = router.currentRoute.value
  // ยังไม่ resolve route แรก หรืออยู่หน้า login → router guard / ขั้นตอน login พาไปเอง
  if (current.matched && !current.matched.length) return
  if (current.path === '/login' || current.path === CHANGE_PASSWORD_PATH) return
  router.push(buildChangePasswordLocation(current.fullPath))
}

// Configure request interceptors
const configureInterceptors = (instance) => {
  // Request interceptor
  instance.interceptors.request.use(
    (config) => {
      const requestId = Math.random().toString(36).substring(7)
      config.requestId = requestId
      activeRequests.add(requestId)

      // Reset loading state if it's stuck
      if (document.hidden) {
        loadingManager.resetLoading()
      }

      return config
    },
    (error) => {
      loadingManager.hideLoading()
      return Promise.reject(error)
    }
  )

  // Response interceptor with enhanced error handling
  instance.interceptors.response.use(
    (response) => {
      if (response.config.requestId) {
        activeRequests.delete(response.config.requestId)
      }
      if (activeRequests.size === 0) {
        loadingManager.hideLoading()
      }
      return response
    },
    (error) => {
      // Clean up request tracking
      if (error.config?.requestId) {
        activeRequests.delete(error.config.requestId)
      }

      // Hide loading state only if it was shown and no other requests are pending
      if (!error.config?.skipLoading && activeRequests.size === 0) {
        loadingManager.hideLoading()
      }

      // Handle canceled requests
      if (axios.isCancel(error)) {
        return Promise.reject(error)
      }

      // Check if this is a printer service error
      const isPrinterError = error.config?.baseURL === ZebraPrinterUrl

      if (isPrinterError) {
        // ถ้า skipError = true ไม่ต้องแสดง modal (เช่น ตอน check status)
        if (!error.config?.skipError) {
          swAlert.error(
            'การเชื่อมต่อกับเครื่องพิมพ์ล้มเหลว',
            'กรุณาตรวจสอบว่าบริการเครื่องพิมพ์กำลังทำงานอยู่และเครื่องพิมพ์เชื่อมต่ออยู่',
            () => {}
          )
          error.handledByAxios = true
        }
        return Promise.reject(error)
      }

      // For jewelry API errors, use the existing error handling
      // Extract error details
      const status = get(error, 'response.status')
      const msg = get(error, 'response.data.message')
      const stacktrace = get(error, 'response.data.stacktrace', null)
      const errorSystem = get(error, 'response.data.errors')

      const authStore = useAuthStore()

      // skipError = opt-in flag (default false) กัน swAlert.error() ขึ้น blocking modal
      // ใช้กับ widget/non-critical call ที่ต้องการ degrade แบบ silent เงียบๆ (เช่น home dashboard)
      // ไม่ครอบคลุม case 401 — token หมดอายุต้อง logout+redirect เสมอไม่ว่า skipError จะเป็นอะไร
      const skipError = !!error.config?.skipError

      // Handle different error cases
      switch (status) {
        case 401:
          {
            let error = ''
            if (error.response?.headers['token-expired']) {
              error = 'Token expired'
            } else if (error.response?.data.message === 'User is inactive or not found') {
              error = 'User is inactive or not found'
            }

            swAlert.error(
              msg,
              `${error ?? `Unauthorise`}`,
              async () => {
                const loginLocation = buildLoginLocation(router.currentRoute.value)
                await authStore.logout()
                router.push(loginLocation)
              },
              stacktrace
            )
          }
          break
        case 400:
          // skipErrorWhen = ผู้เรียกแสดง error กรณีนั้นเองในหน้า (เช่น ใต้ช่องกรอก)
          if (!skipError && !error.config?.skipErrorWhen?.(error.response)) {
            if (msg) {
              swAlert.error(msg, null, () => {}, stacktrace)
            } else if (errorSystem) {
              const messages = Object.values(errorSystem)
              swAlert.error(messages, null, () => {}, stacktrace)
            }
          }
          break

        case 403:
          // ยังไม่เปลี่ยนรหัสที่แอดมินรีเซ็ต — พาไปหน้าเปลี่ยนรหัสแทน popup (หลาย request พร้อมกันได้)
          if (error.response?.data?.code === 'MUST_CHANGE_PASSWORD') {
            authStore.setMustChangePassword(true)
            redirectToChangePassword()
            break
          }
          if (!skipError) {
            swAlert.error(msg || 'คุณไม่มีสิทธิ์ทำรายการนี้', null, () => {}, stacktrace)
          }
          break

        case 429:
          if (!skipError) {
            swAlert.error(msg || 'ทำรายการถี่เกินไป กรุณารอสักครู่แล้วลองใหม่', null, () => {}, stacktrace)
          }
          break

        case 402:
        case 404:
        case 500:
        case 504:
          if (!skipError) {
            if (msg || errorSystem) {
              swAlert.error(msg || JSON.stringify(errorSystem), null, () => {}, stacktrace)
            } else {
              swAlert.error('กรุณาติดผู้พัฒนา', `ERROR : ${status}`, () => {}, stacktrace)
            }
          }
          break

        default:
          if (!skipError) {
            swAlert.error(
              'เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง',
              `Error Code: ${status || 'Unknown'}`,
              () => {},
              stacktrace
            )
          }
      }

      error.handledByAxios = true
      return Promise.reject(error)
    }
  )
}

// Apply interceptors to both axios instances
configureInterceptors(axiosInstance)
configureInterceptors(printerAxiosInstance)

// Enhanced cleanup function
const cleanupRequests = () => {
  loadingManager.resetLoading()
}

// Add enhanced event listeners
if (typeof window !== 'undefined') {
  // Handle page visibility changes
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      loadingManager.resetLoading()
    }
  })

  // Handle page unload
  window.addEventListener('beforeunload', cleanupRequests)
  window.addEventListener('unload', cleanupRequests)

  // Handle navigation events
  window.addEventListener('popstate', cleanupRequests)
}

// GET method for Jewelry API
const fetchData = async (url, params, optionsConfig = {}) => {
  const token = getTokenInfo()
  //console.log('get api token', token)
  const { skipLoading = false, ...restOptions } = optionsConfig

  if (!skipLoading) {
    loadingManager.showLoading()
  }

  const source = createCancelToken()

  const res = await axiosInstance.get(url, {
    ...restOptions,
    headers: {
      Authorization: token,
      ...restOptions?.headers
    },
    params: params,
    cancelToken: source.token,
    skipLoading
  })

  return res.data
}

// POST method for Jewelry API
const postData = async (url, data, optionsConfig = {}) => {
  const token = getTokenInfo()
  const { skipLoading = false, ...restOptions } = optionsConfig

  if (!skipLoading) {
    loadingManager.showLoading()
  }

  const source = createCancelToken()

  const res = await axiosInstance.post(url, data, {
    ...restOptions,
    headers: {
      Authorization: token,
      ...restOptions?.headers
    },
    cancelToken: source.token,
    skipLoading
  })

  return res.data
}

// PUT method for Jewelry API
const putData = async (url, data, optionsConfig = {}) => {
  const token = getTokenInfo()
  const { skipLoading = false, ...restOptions } = optionsConfig

  if (!skipLoading) {
    loadingManager.showLoading()
  }

  const source = createCancelToken()

  const res = await axiosInstance.put(url, data, {
    ...restOptions,
    headers: {
      Authorization: token,
      ...restOptions?.headers
    },
    cancelToken: source.token,
    skipLoading
  })

  return res.data
}

// GET method for Printer API
const fetchPrinterData = async (url, params, optionsConfig = {}) => {
  const { skipLoading = false, skipError = false, apiKey = null, ...restOptions } = optionsConfig

  if (!skipLoading) {
    loadingManager.showLoading()
  }

  const source = createCancelToken()

  const headers = {
    ...restOptions?.headers
  }

  // Add API key if provided
  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`
  }

  try {
    const res = await printerAxiosInstance.get(url, {
      ...restOptions,
      headers,
      params: params,
      cancelToken: source.token,
      skipLoading,
      skipError
    })

    return res.data
  } catch (error) {
    console.error('Printer connection error:', error)

    // Format response for connection failures
    if (!error.response) {
      return {
        status: 'error',
        message: 'ไม่สามารถเชื่อมต่อกับบริการเครื่องพิมพ์ได้',
        serviceStatus: 'stopped',
        printerStatus: 'not_connected'
      }
    }

    throw error
  }
}

// POST method for Printer API
const postPrinterData = async (url, data, optionsConfig = {}) => {
  const { skipLoading = false, apiKey = null, ...restOptions } = optionsConfig

  if (!skipLoading) {
    loadingManager.showLoading()
  }

  const source = createCancelToken()

  const headers = {
    'Content-Type': 'application/json',
    ...restOptions?.headers
  }

  // Add API key if provided
  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`
  }

  try {
    const res = await printerAxiosInstance.post(url, data, {
      ...restOptions,
      headers,
      cancelToken: source.token,
      skipLoading
    })

    return res.data
  } catch (error) {
    console.error('Printer request error:', error)

    // Format response for connection failures
    if (!error.response) {
      return {
        status: 'error',
        message: 'ไม่สามารถเชื่อมต่อกับบริการเครื่องพิมพ์ได้'
      }
    }

    throw error
  }
}

// แก้ไขเฉพาะส่วนที่เกี่ยวข้องกับการเชื่อมต่อ Zebra Printer
const zebraPrinter = {
  get: async (url, params, optionsConfig) =>
    await fetchPrinterData(`${url}`, params, optionsConfig),
  post: async (url, params, optionsConfig) =>
    await postPrinterData(`${url}`, params, optionsConfig),

  // ปรับปรุงฟังก์ชัน testConnection เพื่อจัดการกับผลลัพธ์จาก API server ของเรา
  testConnection: async (optionsConfig = {}) => {
    try {
      const result = await fetchPrinterData('test-connection', {}, optionsConfig)

      // จัดการกับสถานะต่างๆ ที่เราส่งกลับจาก API
      if (result.serviceStatus === 'running') {
        if (result.printerStatus === 'connected') {
          // Case 2.1: Service ทำงานและเชื่อมต่อเครื่องพิมพ์ได้
          return {
            status: 'success',
            message: 'Service และเครื่องพิมพ์พร้อมใช้งาน',
            serviceStatus: 'running',
            printerStatus: 'connected',
            port: result.port,
            baudRate: result.baudRate
          }
        } else {
          // Case 1.1: Service ทำงานแต่ไม่ได้เชื่อมต่อเครื่องพิมพ์
          return {
            status: 'warning',
            message: 'Service ทำงานแต่ไม่ได้เชื่อมต่อเครื่องพิมพ์',
            serviceStatus: 'running',
            printerStatus: 'not_connected',
            port: result.port || 'Not selected',
            baudRate: result.baudRate
          }
        }
      } else {
        // Service ไม่ทำงาน
        return {
          status: 'error',
          message: 'Service ไม่ทำงาน',
          serviceStatus: 'stopped',
          printerStatus: 'unknown'
        }
      }
    } catch (error) {
      // กรณีเกิดข้อผิดพลาดในการเชื่อมต่อกับ Service
      console.error('Service connection error:', error)
      return {
        status: 'error',
        message: 'ไม่สามารถเชื่อมต่อกับ Service ได้',
        serviceStatus: 'stopped',
        printerStatus: 'unknown'
      }
    }
  },

  // ปรับปรุงฟังก์ชันพิมพ์ ZPL

  printZPL: async (zplData, optionsConfig = {}) => {
    try {
      const result = await postPrinterData('print', { data: zplData }, optionsConfig)

      if (result.status === 'success') {
        // Case 2.2: พิมพ์สำเร็จ
        return {
          status: 'success',
          message: 'พิมพ์สำเร็จ',
          serviceStatus: 'running',
          printerStatus: 'connected'
        }
      } else {
        // พิมพ์ไม่สำเร็จด้วยสาเหตุที่ระบุใน API
        return {
          status: 'error',
          message: result.message || 'พิมพ์ไม่สำเร็จ',
          serviceStatus: result.serviceStatus || 'running',
          printerStatus: result.printerStatus || 'error'
        }
      }
    } catch (error) {
      // Case 1.2: ส่งข้อมูลมาพิมพ์แต่ไม่สามารถพิมพ์ได้
      console.error('Print error:', error)
      return {
        status: 'error',
        message: 'ไม่สามารถพิมพ์ได้',
        serviceStatus: 'running',
        printerStatus: 'not_connected'
      }
    }
  },

  // ฟังก์ชันสำหรับพิมพ์ ZPL หลายรายการพร้อมกัน
  printsZPL: async (zplData, optionsConfig = {}) => {
    try {
      // เรียกใช้ API /print-batch
      const items = zplData.map((zpl) => ({ data: zpl }))
      const result = await postPrinterData('prints', { items }, optionsConfig)

      // ตรวจสอบผลลัพธ์
      if (result.status === 'success') {
        // พิมพ์ทุกรายการสำเร็จ
        return {
          status: 'success',
          message: result.message || `พิมพ์ทั้งหมด ${result.success} รายการสำเร็จ`,
          summary: {
            total: result.total,
            success: result.success,
            failed: result.failed
          },
          results: result.results,
          serviceStatus: 'running',
          printerStatus: 'connected'
        }
      } else if (result.status === 'partial') {
        // พิมพ์บางรายการสำเร็จ บางรายการล้มเหลว
        return {
          status: 'partial',
          message:
            result.message ||
            `พิมพ์สำเร็จบางส่วน: สำเร็จ ${result.success} รายการ, ล้มเหลว ${result.failed} รายการ`,
          summary: {
            total: result.total,
            success: result.success,
            failed: result.failed
          },
          results: result.results,
          serviceStatus: 'running',
          printerStatus: 'connected'
        }
      } else {
        // พิมพ์ทุกรายการล้มเหลว
        return {
          status: 'error',
          message: result.message || 'พิมพ์ไม่สำเร็จทั้งหมด',
          summary: {
            total: result.total || zplData.length,
            success: result.success || 0,
            failed: result.failed || zplData.length
          },
          results: result.results,
          serviceStatus: result.serviceStatus || 'running',
          printerStatus: result.printerStatus || 'error'
        }
      }
    } catch (error) {
      console.error('Print batch error:', error)
      return {
        status: 'error',
        message: 'ไม่สามารถเชื่อมต่อกับเซอร์วิส',
        serviceStatus: 'unknown',
        printerStatus: 'unknown'
      }
    }
  },

  // ปรับปรุงฟังก์ชันดึงสถานะเพื่อรองรับการตอบกลับจาก API ของเรา
  getStatus: async (optionsConfig = {}) => {
    try {
      const result = await fetchPrinterData('status', {}, optionsConfig)

      // แก้ไขให้ตรงกับรูปแบบที่ API server ของเราส่งกลับ
      // ตรวจสอบว่า API ส่งกลับข้อมูลในรูปแบบที่คาดหวังหรือไม่
      if (result.service && result.printer) {
        // กรณี API ส่งกลับในรูปแบบที่มี service และ printer แยกกัน
        return {
          status: 'success',
          service: result.service,
          printer: result.printer
        }
      } else {
        // กรณี API ส่งกลับในรูปแบบเก่า (เข้ากันได้กับโค้ดเดิม)
        return {
          status: result.status || 'success',
          serviceStatus: result.serviceStatus || 'unknown',
          printerStatus: result.printerStatus || 'unknown',
          message: result.message || 'ดึงสถานะสำเร็จ'
        }
      }
    } catch (error) {
      console.error('Status check error:', error)
      return {
        status: 'error',
        message: 'ไม่สามารถตรวจสอบสถานะได้',
        serviceStatus: 'unknown',
        printerStatus: 'unknown'
      }
    }
  }
}

export default {
  // ส่วนอื่นๆ ยังคงเหมือนเดิม
  jewelry: {
    get: async (url, params, optionsConfig) => await fetchData(`${url}`, params, optionsConfig),
    post: async (url, params, optionsConfig) => await postData(`${url}`, params, optionsConfig),
    put: async (url, params, optionsConfig) => await putData(`${url}`, params, optionsConfig)
  },
  zebraPrinter: zebraPrinter
}

// export default {
//   jewelry: {
//     get: async (url, params, optionsConfig) => await fetchData(`${url}`, params, optionsConfig),
//     post: async (url, params, optionsConfig) => await postData(`${url}`, params, optionsConfig)
//   },
//   zebraPrinter: {
//     get: async (url, params, optionsConfig) =>
//       await fetchPrinterData(`${url}`, params, optionsConfig),
//     post: async (url, params, optionsConfig) =>
//       await postPrinterData(`${url}`, params, optionsConfig),
//     testConnection: async (optionsConfig = {}) => {
//       return await fetchPrinterData('test-connection', {}, optionsConfig)
//     },
//     printZPL: async (zplData, optionsConfig = {}) => {
//       return await postPrinterData('print', { data: zplData }, optionsConfig)
//     },
//     getStatus: async (optionsConfig = {}) => {
//       return await fetchPrinterData('status', {}, optionsConfig)
//     }
//   }
// }
