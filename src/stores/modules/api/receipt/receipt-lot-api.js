import { defineStore } from 'pinia'
import api from '@/axios/axios-helper.js'

export const useReceiptLotApiStore = defineStore('receiptLot', {
  actions: {
    async fetchSearch(keyword, { skipError = false, skipLoading = true } = {}) {
      const res = await api.jewelry.post(
        'ReceiptLot/Search',
        { keyword },
        { skipLoading, skipError }
      )
      return Array.isArray(res) ? res : []
    },

    async fetchSkuGold(productNumbers, { skipLoading = true } = {}) {
      const res = await api.jewelry.post(
        'ReceiptLot/SkuGold',
        { productNumbers },
        { skipLoading, skipError: true }
      )
      return Array.isArray(res) ? res : []
    },

    async fetchSuggestByProduct(productNumbers) {
      const res = await api.jewelry.post(
        'ReceiptLot/SuggestByProduct',
        { productNumbers },
        { skipLoading: true, skipError: true }
      )
      return Array.isArray(res) ? res : []
    }
  }
})
