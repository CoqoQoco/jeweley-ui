import { defineStore } from 'pinia'
import api from '@/axios/axios-helper.js'
import { useAuthStore } from '@/stores/modules/authen/authen-store.js'

// import {
//   //formatISOString,
//   //formatDate
//   //formatDateTime
// } from '@/services/utils/dayjs.js'

//import swAlert from '@/services/alert/sweetAlerts.js'
//import { CsvHelper } from '@/services/utils/export-excel.js'
//import { ExcelHelper } from '@/services/utils/excel-js.js'

export const useUserApiStore = defineStore('userStore', {
  state: () => ({
    listUser: {},
    listUserTotal: 0,
    listMyJob: {},
    listMyJobTotal: 0
  }),

  actions: {
    initRequest(from) {
      //console.log('initRequest', formValue)
      return {
        search: {
          username: from.username ?? null,
          isActive: from.isActive ?? null,
          isNew: from.isNew ?? null,
          roleId: from.roleId ?? null
        }
      }
    },

    async fetchDataList({ take, skip, sort, form }) {
      try {
        this.listUser = {}
        const param = {
          take,
          skip,
          sort,
          ...this.initRequest(form)
        }

        const res = await api.jewelry.post('User/List', param)
        if (res) {
          this.listUserTotal = res.total
          return res
        } else {
          this.listUserTotal = 0
          return {}
        }
      } catch (error) {
        console.error('Error fetching user list:', error)
      }
    },

    async fetchSaleOptions() {
      return await api.jewelry.get('User/SaleOptions', null, { skipError: true })
    },

    async fetchGetAccount({ id, skipLoading = false }) {
      const param = {
        id
      }

      const res = await api.jewelry.get('User/GetAccount', param, { skipLoading })
      if (res) {
        localStorage.setItem('profile-dk', JSON.stringify(this.user))
        return res
      } else {
        return {}
      }
    },
    async fetchGetUser() {
      const res = await api.jewelry.get('User/Get')
      if (res) {
        localStorage.removeItem('user-dk')
        localStorage.setItem('user-dk', JSON.stringify(res))
        if (typeof res.mustChangePassword === 'boolean') {
          useAuthStore().setMustChangePassword(res.mustChangePassword)
        }
      }
    },

    async fetchForceResetPassword({ id, username }) {
      return await api.jewelry.post('User/ForceResetPassword', { id, username })
    },

    async fetchUpdateAccount({ formValue }) {
      let restOptions = {
        headers: {
          'Content-Type': `multipart/form-data`
        }
      }
      return await api.jewelry.post('User/UpdateAccount', formValue, {
        skipLoading: true,
        restOptions: restOptions
      })
    },
    async fetchActiveAccount({ form }) {
      try {
        const res = await api.jewelry.post('User/Active', form)
        if (res) {
          return res
        } else {
          return {}
        }
      } catch (error) {
        console.error('Error fetching user active account:', error)
      }
    },
    async fetchInactiveAccount({ form }) {
      try {
        const res = await api.jewelry.post('User/Inactive', form)
        if (res) {
          return res
        } else {
          return {}
        }
      } catch (error) {
        console.error('Error fetching user inactive account:', error)
      }
    },

    async fetchListMyJob({ take = 10, skip = 0, sort = null, search = {} } = {}) {
      try {
        this.listMyJob = {}
        const param = {
          take,
          skip,
          sort,
          search
        }

        const res = await api.jewelry.post('User/ListMyJob', param)
        if (res) {
          this.listMyJobTotal = res.total
          return res
        } else {
          this.listMyJobTotal = 0
          return {}
        }
      } catch (error) {
        console.error('Error fetching list my job:', error)
        this.listMyJobTotal = 0
        return {}
      }
    },

    async fetchInactiveMyJob({ id, jobRunning }) {
      return await api.jewelry.post('User/InactiveMyJob', { id, jobRunning })
    }
  }
})
