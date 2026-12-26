import { defineStore } from 'pinia'
import api from '@/axios/axios-helper.js'
import {
  formatISOString,
  formatDate
  //formatDateTime
} from '@/services/utils/dayjs.js'
//import swAlert from '@/services/alert/sweetAlerts.js'
//import { CsvHelper } from '@/services/utils/export-excel.js'
import { ExcelHelper } from '@/services/utils/excel-js.js'

export const usrStockProductReceiptApiStore = defineStore('stockProductReceipt', {
  state: () => ({
    dataSearch: {},
    dataSearchExport: {}
  }),
  actions: {
    initSearchRequeast(form) {
      console.log('initSearchRequeast', form)
      return {
        search: {
          recieptStart: form.recieptStart ? formatISOString(form.recieptStart) : null,
          recieptEnd: form.recieptEnd ? formatISOString(form.recieptEnd) : null,

          running: form.receiptNumber,
          ...(form.receiptNumbers && { runnings: form.receiptNumbers }),
        //   stockNumber: form.stockNumber,

        //   mold: form.mold,
        //   woText: form.woText,

        //   productType: form.productType ? [...form.productType] : null,
        //   productNumber: form.productNumber
        }
      }
    },

    async fetchDataSearch({ take, skip, sort, form }) {
      try {
        this.dataSearch = {}
        const param = {
          take,
          skip,
          sort,
          ...this.initSearchRequeast(form)
        }

        const res = await api.jewelry.post('StockProduct/PlanReceiptList', param)
        if (res) {
          this.dataSearch = { ...res }
        } else {
          this.dataSearch = {}
        }
      } catch (error) {
        console.error('Error fetching stock product data:', error)
        throw error
      }
    },
    async fetchDataSearchExport({ sort, form, title }) {
      if (form.receiptNumbers && !form.receiptNumbers.length) return false

      try {
        this.dataSearchExport = {}
        const param = {
          take: 0,
          skip: 0,
          sort: sort,
          ...this.initSearchRequeast(form)
        }

        const res = await api.jewelry.post('StockProduct/PlanReceiptList', param)
        if (res) {
          // API รุ่นเก่าไม่รู้จัก runnings จะคืนใบรับทั้งระบบ จึงกรองให้เหลือเฉพาะเลขที่ขอ
          const rows = form.receiptNumbers
            ? res.data.filter((item) => form.receiptNumbers.includes(item.receiptNumber))
            : res.data
          const dataExcel = rows.map((item) => ({
            WO: item.wo,
            'WO No.': item.woNumber,
            เลขที่รับสินค้า: item.receiptNumber,
            วันที่รับสินค้า: formatDate(item.receiptDate),
            //เลขที่สินค้า: item.stockNumber,
            เเม่พิมพ์: item.mold,
            รหัสสินค้า: item.productNumber,
            ประเภทสินค้า: item.productTypeName,
            จำนวนสินค้า: item.productQty,
            ประเภททอง_เงิน: item.gold,
            ขนาดทอง_เงิน: item.goldSize
          }))

          console.log('dataExcel title', title)

          const options = {
            filename: title ? `${title}.xlsx` : `เอกสารโอนสินค้า_.xlsx`,
            sheetName: title ? `${title}.xlsx` : `เอกสารโอนสินค้า_.xlsx`,
            // ลบ columnWidths ออกเพื่อให้ใช้ค่า default width จาก ExcelHelper
            styles: {
              ...ExcelHelper.defaultStyles,
              headerFill: {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: '921313' } // สีน้ำเงินเข้ม
              }
            }
          }

          // เรียกใช้งาน
          return await ExcelHelper.exportToExcel(dataExcel, options)

          //CsvHelper.exportToCsv(dataExcel, `เอกสารรับสินค้า: ${form.receiptNumber}`)
        }
        return false
      } catch (error) {
        console.error('Error fetching stock product export data:', error)
        throw error
      }
    }
  }
})
