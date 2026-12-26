// src/stores/modules/auth/auth-store.js
import { defineStore } from 'pinia'
import api from '@/axios/axios-helper.js'
import { storage } from '@/services/storage.js'

import { useLoadingStore } from '@/stores/modules/master/loading-store.js'

const MUST_CHANGE_KEY = 'must-change-password-dk'

// API ไม่มี error code — เทียบข้อความตรงตัวกับ UserService.ChangeMyPassword (ข้อความเปลี่ยน = กลับไปเป็น popup ปกติ)
const WRONG_CURRENT_PASSWORD_MESSAGE = 'รหัสผ่านเดิมไม่ถูกต้อง'
const isWrongCurrentPassword = (response) =>
  response?.status === 400 && response.data?.message === WRONG_CURRENT_PASSWORD_MESSAGE

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token-dk') || null,
    user: JSON.parse(localStorage.getItem('user-dk')) || null,
    error: null,
    mustChangePassword: storage.getItem(MUST_CHANGE_KEY) === 'true',
    releasedByServer: false,
    permissions: JSON.parse(localStorage.getItem('permissions-dk') || '[]'),
    userMenus: []
  }),

  getters: {
    // Auth Status
    isAuthenticated: (state) => !!state.token,
    getUser: (state) => state.user,
    getError: (state) => state.error,

    // User Info
    getUserFullName: (state) => {
      if (!state.user) return ''
      return `${state.user.firstName} ${state.user.lastName}`
    },
    getUserRole: (state) => state.user?.role || '',

    // Permissions & Menus
    getPermissions: (state) => state.permissions,
    getUserMenus: (state) => state.userMenus,
    hasPermission: (state) => (permission) => state.permissions.includes(permission)
  },

  actions: {
    handleError(error, message) {
      console.error(message, error)
      this.error = error
      throw error
    },

    clearError() {
      this.error = null
    },

    setMustChangePassword(value) {
      this.mustChangePassword = value === true
      if (this.mustChangePassword) storage.setItem(MUST_CHANGE_KEY, 'true')
      else storage.removeItem(MUST_CHANGE_KEY)
    },

    clearAuth() {
      this.token = null
      this.user = null

      this.permissions = []
      this.userMenus = []
      this.error = null
      this.setMustChangePassword(false)
      this.releasedByServer = false

      localStorage.removeItem('token-dk')
      localStorage.removeItem('user-dk')
      localStorage.removeItem('permissions-dk')
      //delete api.jewelry.defaults.headers.common['Authorization']
    },

    async login({ username, password }) {
      const loadingStore = useLoadingStore()

      //loadingStore.showLoading()
      try {
        this.clearError()

        // Login request
        const response = await api.jewelry.post('Landing/login', {
          username,
          password
        })


        if (response) {

          const token = response.token


          // Set authentication data
          this.token = response.token

          // Save to localStorage
          localStorage.setItem('token-dk', `Bearer ${token}`)
          this.setMustChangePassword(response.mustChangePassword)
          this.releasedByServer = false


          // Fetch user profile after successful login
          await this.fetchUserProfile()
          loadingStore.hideLoading()
          return true
        }
      } catch (error) {
        return this.handleError(error, 'Login failed')
      }
      loadingStore.hideLoading()
    },
    async logout() {
      try {
        //await api.jewelry.post('auth/logout')
        this.clearAuth()
        return true
      } catch (error) {
        return this.handleError(error, 'Logout failed')
      }
    },
    async checkDupUsername({ username }) {
      try {
        // Login request
        const response = await api.jewelry.get(
          'Landing/CheckDupUsername',
          {
            username
          },
          {
            skipLoading: true
          }
        )

        return response
      } catch (error) {
        return this.handleError(error, 'Login failed')
      }
    },
    async register({ form }) {
      try {
        const param = {
          username: form.username,
          password: form.password,
          firstname: form.firstname,
          lastname: form.lastname
        }

        // Login request
        const response = await api.jewelry.post('Landing/Register', param)

        return response
      } catch (error) {
        return this.handleError(error, 'Login failed')
      }
    },

    async fetchUserProfile() {
      const loadingStore = useLoadingStore()
      try {
        // Get user profile data
        const userProfile = await api.jewelry.get('User/Get')

        // API รุ่นเก่าไม่มี field นี้ — คงค่าเดิมไว้
        if (typeof userProfile.mustChangePassword === 'boolean') {
          this.setMustChangePassword(userProfile.mustChangePassword)
        }

        // Get user image from Azure Blob Storage
        if (userProfile.imageName) {
          // Import helper function
          const { getAzureBlobAsBase64 } = await import('@/config/azure-storage-config.js')

          // Build blob path
          // If imageName already has path like "User/admin-1.png", use as-is
          // Otherwise, prepend "User/" folder
          const blobPath = userProfile.imageName.includes('/')
            ? userProfile.imageName
            : `User/Profile/${userProfile.imageName}`

          // Get image as base64
          const base64Image = await getAzureBlobAsBase64(blobPath, 'user')

          // Add to user profile
          if (base64Image) {
            userProfile.image = base64Image
          }
        }

        // Load permissions from API (fallback to empty if fails)
        const permRes = await api.jewelry.get('Permission/MyPermissions').catch(() => null)
        this.permissions = permRes || []
        localStorage.setItem('permissions-dk', JSON.stringify(this.permissions))

        // Update state with fetched data
        this.user = { ...this.user, ...userProfile }

        // Update user in localStorage
        localStorage.setItem('user-dk', JSON.stringify(this.user))

        loadingStore.hideLoading()
        return {
          profile: this.user,
          permissions: this.permissions,
          userMenus: this.userMenus
        }
      } catch (error) {
        loadingStore.hideLoading()
        return this.handleError(error, 'Error fetching user profile')
      }
    },

    async updateProfile(profileData) {
      try {
        const response = await api.jewelry.put('auth/profile', profileData)
        this.user = response
        localStorage.setItem('user', JSON.stringify(response))
        return true
      } catch (error) {
        return this.handleError(error, 'Error updating profile')
      }
    },

    // ปลดการบังคับเมื่อ server บอกว่าไม่ต้องเปลี่ยนแล้ว (เช่นปลดด้วย SQL ฉุกเฉิน) — เรียกไม่สำเร็จ = คงเดิม ไม่มี popup
    async releaseForcedPasswordIfCleared() {
      // ปลดได้ครั้งเดียวต่อรอบ กันวนลูปถ้า API อื่นยังตอบ MUST_CHANGE_PASSWORD สวนกับ User/Get
      if (!this.mustChangePassword || this.releasedByServer) return false

      const profile = await api.jewelry
        .get('User/Get', null, { skipError: true, skipLoading: true })
        .catch(() => null)
      if (profile?.mustChangePassword !== false) return false

      this.releasedByServer = true
      this.setMustChangePassword(false)
      await this.fetchUserProfile().catch(() => null)
      return true
    },

    async changeMyPassword({ currentPassword, newPassword }) {
      // รหัสเดิมผิดแสดงใต้ช่องแทน popup — error อื่นให้ axios-helper จัดการตามเดิม
      const response = await api.jewelry
        .post(
          'User/ChangeMyPassword',
          { currentPassword, newPassword },
          { skipErrorWhen: isWrongCurrentPassword }
        )
        .catch((error) => {
          if (isWrongCurrentPassword(error.response)) return { wrongCurrentPassword: true }
          throw error
        })
      if (response?.wrongCurrentPassword) return { changed: false, wrongCurrentPassword: true }
      if (!response?.token) return { changed: false }

      this.token = `Bearer ${response.token}`
      storage.setItem('token-dk', this.token)
      this.setMustChangePassword(false)

      // โหลด profile/permissions ใหม่ (ระหว่างถูกบังคับอาจโหลดไม่ได้) — ล้มก็ยังถือว่าเปลี่ยนรหัสสำเร็จ
      await this.fetchUserProfile().catch(() => null)
      return { changed: true }
    }
  }
})
