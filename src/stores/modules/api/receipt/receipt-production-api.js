import { defineStore } from 'pinia'
import api from '@/axios/axios-helper.js'
import { formatDate } from '@/services/utils/dayjs.js'
//import swAlert from '@/services/alert/sweetAlerts.js'
//import { CsvHelper } from '@/services/utils/export-excel.js'
import { ExcelHelper } from '@/services/utils/excel-js.js'
import { buildExcelRows } from '@/services/helper/goods-receipt-report/goods-receipt-report.js'

// Darft/Confirm ของใบเดียวกันต้องยิงทีละคำขอ เพราะแต่ละครั้งที่สำเร็จ server ออก receiptVersion ใหม่
const writeQueues = new Map()
const confirmingReceipts = new Set()

function postWithVersion(store, url, formValue, options) {
  const { receiptNumber } = formValue
  const run = async () => {
    // อ่านตอนยิงจริง: payload อาจค้างรอใน modal หรือรอคำขอก่อนหน้า
    const version = store.receiptVersions[receiptNumber]
    const payload = version == null ? formValue : { ...formValue, receiptVersion: version }
    const res = await api.jewelry.post(url, payload, options)
    if (res?.receiptVersion != null) store.receiptVersions[receiptNumber] = res.receiptVersion
    return res
  }
  const result = (writeQueues.get(receiptNumber) ?? Promise.resolve()).then(run)
  writeQueues.set(
    receiptNumber,
    result.catch(() => {})
  )
  return result
}

export const useReceiptProductionApiStore = defineStore('receiptProduction', {
  state: () => ({
    dataListPlan: {},
    dataListPlanTotalRecord: 0,

    // { [receiptNumber]: receiptVersion } — API เก่าไม่คืน = ไม่ส่ง
    receiptVersions: {},

    dataReceiptHistory: {},
    dataReceiptHistoryTotalRecord: 0
  }),

  actions: {
    isConfirming(receiptNumber) {
      return confirmingReceipts.has(receiptNumber)
    },

    initeListPlanRequest(formValue) {
      //console.log('initRequest', formValue)
      return {
        search: {
          //start: formValue.start ? formatISOString(formValue.start) : null,
          //end: formValue.end ? formatISOString(formValue.end) : null,

          wo: formValue.wo
        }
      }
    },

    async fetchDataListPlan({ take, skip, sort, formValue }) {
      try {
        this.dataListPlan = {}
        //console.log('fetchDataListPlan', formValue)
        const param = {
          take,
          skip,
          sort,
          search: {
            ...formValue
          }
        }

        const res = await api.jewelry.post('ReceiptProduction/ListPlan', param)
        if (res) {
          this.dataListPlan = { ...res }
          this.dataListPlanTotalRecord = res.total
        } else {
          this.dataListPlan = {}
          this.dataListPlanTotalRecord = 0
        }
      } catch (error) {
        console.error('Error fetchDataListPlan:', error)
        throw error
      }
    },
    async fetchDataGetPlan({ formValue, skipLoading }) {
      try {
        //console.log('fetchDataGetPlan', formValue)
        const param = {
          running: formValue.running
        }
        // รอคำขอเขียนของใบนี้จบก่อน ไม่งั้นได้ version และข้อมูลเก่า
        await writeQueues.get(param.running)
        const res = await api.jewelry.post('ReceiptProduction/GetPlan', param, {
          skipLoading: skipLoading
        })
        if (res) this.receiptVersions[res.receiptNumber] = res.receiptVersion
        return res
      } catch (error) {
        console.error('Error fetchDataGetPlan:', error)
        throw error
      }
    },
    async fetchCreateDraft({ formValue }) {
      try {
        return await postWithVersion(this, 'ReceiptProduction/Darft', formValue, {
          skipLoading: true
        })
      } catch (error) {
        console.error('Error fetchCreateDraft:', error)
        throw error
      }
    },
    async fetchConfirm({ formValue }) {
      // กดซ้ำระหว่างรอ = ทิ้ง ไม่รับสินค้าซ้ำ
      if (confirmingReceipts.has(formValue.receiptNumber)) return null
      confirmingReceipts.add(formValue.receiptNumber)
      try {
        return await postWithVersion(this, 'ReceiptProduction/Confirm', formValue, {
          skipLoading: false
        })
      } catch (error) {
        console.error('Error fetchConfirm:', error)
        throw error
      } finally {
        confirmingReceipts.delete(formValue.receiptNumber)
      }
    },

    async fetchConfirmHistory({ take, skip, sort, formValue, skipLoading }) {
      this.dataReceiptHistory = {}
      //console.log('fetchDataListPlan', formValue)
      const param = {
        take,
        skip,
        sort,
        search: {
          ...formValue
        }
      }
      const res = await api.jewelry.post('ReceiptProduction/ListHistory', param, {
        skipLoading: skipLoading
      })

      if (res) {
        this.dataReceiptHistory = { ...res }
        this.dataReceiptHistoryTotalRecord = res.total
      } else {
        this.dataReceiptHistory = {}
        this.dataReceiptHistoryTotalRecord = 0
      }
    },
    async fetchConfirmHistoryAll({ sort, formValue }) {
      const param = {
        take: 0,
        skip: 0,
        sort,
        search: {
          ...formValue
        }
      }
      return await api.jewelry.post('ReceiptProduction/ListHistory', param, {
        skipLoading: false
      })
    },
    async fetchConfirmHistoryExport({ sort, formValue, labels }) {
      const res = await this.fetchConfirmHistoryAll({ sort, formValue })

      if (res?.data?.length) {
        const dataExcel = buildExcelRows(res.data, res.aggregates, labels, 'production')

        const options = {
          filename: `${labels.pdfTitle}_[${formatDate(new Date())}].xlsx`,
          sheetName: labels.pdfTitle,
          styles: {
            ...ExcelHelper.defaultStyles,
            headerFill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: '921313' }
            }
          }
        }

        ExcelHelper.exportToExcel(dataExcel, options)
      }
    }
  }
})
