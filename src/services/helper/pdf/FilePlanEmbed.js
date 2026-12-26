//import dayjs from 'dayjs'
import { formatDate } from '@/services/utils/dayjs'

import dayjs from 'dayjs'
import { initPdfMake } from '@/services/utils/pdf-make'
import { PDF_FONT_DOT_MATRIX } from '@/services/helper/pdf/shared/pdf-theme.js'

const NUMBER_FONT_SIZE = 9.5
const WORK_ORDER_FONT_SIZE = 10

// src/services/pdf/embedSlipPdf.js
//import dayjs from 'dayjs'
//import { formatDate } from '@/services/utils/dayjs'

export class EmbedSlipPdfBuilder {
  constructor(data, urlImage) {
    this.data = data
    this.urlImage = urlImage
  }

  getHeaderContent() {
    return {
      columns: [
        { text: 'บริษัท ดวงเเก้ว จิวเวลรี่ แมนูแฟคเจอเรอร์ จำกัด', width: '*' },
        { text: 'สลิปจ่ายฝัง', width: 'auto', alignment: 'right' }
      ],
      bold: true,
      fontSize: 11,
      margin: [5, 0, 5, 0],
      border: [false, false, false, true]
    }
  }

  getSubHeaderContent() {
    return {
      table: {
        widths: ['*'],
        body: [
          [
            {
              columns: [
                `วัตถุดิบ : ${this.data.gold}`,
                { text: dayjs().format('DD/MM/YYYY HH:mm:ss'), alignment: 'right' }
              ],
              fontSize: 9,
              border: [false, false, false, true]
            }
          ]
        ]
      },
      layout: {
        defaultBorder: false
      },
      margin: [0, 0, 0, 5]
    }
  }

  buildTablePriceBody() {
    const body = []

    // Header
    body.push([
      this.setTablePriceTitle('รายละเอียด'),
      this.setTablePriceTitleTextRight('จำนวนจ่าย'),
      this.setTablePriceTitleTextRight('น้ำหนักจ่าย'),
      this.setTablePriceTitleTextRight('น้ำหนักรับ'),
      this.setTablePriceTitleTextRight('จำนวนรับ'),
      this.setTablePriceTitleTextRight('ราคา/หน่วย'),
      this.setTablePriceTitleTextRight('ราคา')
    ])

    // Content rows
    let total = 0
    this.data.values.forEach((item) => {
      total += item.totalWages
      body.push([
        this.setTablePriceRow(
          `${formatDate(item.requestDate)} ${item.description ? `[${item.description}]` : ''}`
        ),
        this.setTablePriceRowTextRight(item.goldQtySend),
        this.setTablePriceRowTextRight(item.goldWeightSend),
        this.setTablePriceRowTextRight(item.goldWeightCheck),
        this.setTablePriceRowTextRight(item.goldQtyCheck),
        this.setTablePriceRowTextRight(
          item.wages ? Number(item.wages).toFixed(2).toLocaleString() : '0.00'
        ),
        this.setTablePriceRowTextRight(
          item.totalWages ? Number(item.totalWages).toFixed(2).toLocaleString() : '0.00'
        )
      ])
    })

    // Footer
    body.push([
      this.setTablePriceFooter(''),
      this.setTablePriceFooter(''),
      this.setTablePriceFooter(''),
      this.setTablePriceFooter(''),
      this.setTablePriceFooter(''),
      this.setTablePriceFooterTextRight('รวมราคา'),
      this.setTablePriceFooterTextRight(total ? Number(total).toFixed(2).toLocaleString() : '0.00')
    ])

    return body
  }

  getTablePriceContent() {
    return {
      fontSize: 8, // ลดขนาด font
      margin: [2, 2, 0, 0], // ลด margin
      table: {
        headerRows: 1,
        // ห้ามใช้ '*': pdfmake ขยายคอลัมน์ตามคำไทยที่ตัดไม่ได้ ทำให้ยอดเงินหลุดขอบ
        widths: [156, 40, 41, 41, 38, 44, 50],
        body: this.buildTablePriceBody(),
        layout: {
          defaultBorder: false,
          paddingLeft: function (i) {
            return 1
          }, // ลด padding
          paddingRight: function (i) {
            return 1
          },
          paddingTop: function (i) {
            return 1
          },
          paddingBottom: function (i) {
            return 1
          }
        }
      }
    }
  }

  getMainContentTable() {
    // Get first value for item details
    const firstItem = this.data.values[0]

    return {
      table: {
        widths: [70, '*'],
        margin: [0, 0, 0, 0],
        body: [
          [
            // Image cell
            {
              table: {
                widths: ['*'],
                body: [
                  [
                    {
                      stack: [
                        this.urlImage
                          ? {
                              image: this.urlImage,
                              width: 70,
                              height: 70,
                              alignment: 'center',
                              margin: [0, 2, 0, 2]
                            }
                          : {
                              text: 'ไม่มีรูป',
                              width: 70,
                              height: 70,
                              alignment: 'center',
                              fontSize: 10,
                              color: '#999999',
                              margin: [0, 25, 0, 0]
                            }
                      ]
                    }
                  ]
                ]
              },
              layout: {
                defaultBorder: true
              },
              margin: [0, 0, 0, 0]
            },
            // Information cell
            {
              table: {
                widths: [129, 129, 129, 60],
                body: [
                  [
                    // WO Info
                    {
                      margin: [5, 0, 0, 0],
                      stack: [
                        { text: 'เลขที่ W.O.', style: 'title' },
                        { text: `${this.data.wo}`, style: 'desc', fontSize: WORK_ORDER_FONT_SIZE },
                        {
                          text: `[ ${this.data.mold} ]`,
                          style: 'desc',
                          fontSize: WORK_ORDER_FONT_SIZE
                        }
                      ]
                    },
                    // Gold Info
                    {
                      margin: [0, 0, 0, 0],
                      stack: [
                        { text: 'รหัสสินค้า', style: 'title' },
                        { text: this.data.product, style: 'desc' }
                      ]
                    },
                    // Worker Info
                    {
                      stack: [
                        { text: 'ช่างรับงาน', style: 'title' },
                        { text: this.data.worker, style: 'desc' }
                      ]
                    },
                    {
                      stack: [
                        { text: '', style: 'title' },
                        { text: '', style: 'desc' }
                      ]
                    }
                  ],
                  [
                    {
                      colSpan: 4,
                      stack: [this.getTablePriceContent()]
                    },
                    {},
                    {},
                    {}
                  ]
                ]
              },
              layout: {
                defaultBorder: false
              }
            }
          ]
        ]
      },
      layout: {
        defaultBorder: false
      }
    }
  }

  buildGoldLossBody() {
    const goldLossPrice = Number(this.data.goldLossPrice ?? 0)
    const signColor = (val) => (val >= 0 ? '#007060' : '#cc0000')
    const fmtSign = (val) => {
      const sign = val >= 0 ? '+' : '-'
      return `${sign}${Math.abs(val).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`
    }
    const fmt3 = (val) => Number(val).toFixed(3)

    const body = []

    // Header
    body.push([
      this.setTablePriceTitle('รายละเอียด'),
      this.setTablePriceTitleTextRight('น.จ่าย'),
      this.setTablePriceTitleTextRight('น.รับ'),
      this.setTablePriceTitleTextRight('ขาด/เกิน'),
      this.setTablePriceTitleTextRight('%loss'),
      this.setTablePriceTitleTextRight('น.loss ได้'),
      this.setTablePriceTitleTextRight('น.loss'),
      this.setTablePriceTitleTextRight('เงิน ได้/ขาด')
    ])

    let moneyTotal = 0

    this.data.values
      .filter((item) => {
        const weightSend = Number(item.goldWeightSend ?? 0)
        const weightCheck = Number(item.goldWeightCheck ?? 0)
        const lossPercent = Number(item.lossPercent ?? 0)
        // ข้ามแถวที่เป็นศูนย์ทั้งแถว (รายการค่าแรงที่ไม่มีน้ำหนักทอง)
        return weightSend !== 0 || weightCheck !== 0 || lossPercent !== 0
      })
      .forEach((item) => {
      const weightSend = Number(item.goldWeightSend ?? 0)
      const weightCheck = Number(item.goldWeightCheck ?? 0)
      const rawLoss = weightSend - weightCheck
      const lossPercent = Number(item.lossPercent ?? 0)
      const weightLossAllowed = weightCheck * (lossPercent / 100)
      const weightLossActual = Math.round((weightLossAllowed - rawLoss) * 10000) / 10000
      const moneyDiff = Math.round(weightLossActual * 100) / 100 * goldLossPrice
      moneyTotal += moneyDiff

      body.push([
        this.setTablePriceRow(item.lossRemark ?? ''),
        this.setTablePriceRowTextRight(fmt3(weightSend)),
        this.setTablePriceRowTextRight(fmt3(weightCheck)),
        {
          text: fmtSign(-rawLoss),
          alignment: 'right',
          fontSize: NUMBER_FONT_SIZE,
          //color: signColor(-rawLoss),
          border: [false, false, false, false]
        },
        this.setTablePriceRowTextRight(`${lossPercent}%`),
        this.setTablePriceRowTextRight(fmt3(weightLossAllowed)),
        {
          text: fmtSign(weightLossActual),
          alignment: 'right',
          fontSize: NUMBER_FONT_SIZE,
          //color: signColor(weightLossActual),
          border: [false, false, false, false]
        },
        {
          text: fmtSign(moneyDiff),
          alignment: 'right',
          fontSize: NUMBER_FONT_SIZE,
          //color: signColor(moneyDiff),
          border: [false, false, false, false]
        }
      ])
    })

    // Footer
    body.push([
      this.setTablePriceFooter(''),
      this.setTablePriceFooter(''),
      this.setTablePriceFooter(''),
      this.setTablePriceFooter(''),
      this.setTablePriceFooter(''),
      this.setTablePriceFooter(''),
      this.setTablePriceFooterTextRight('รวม ได้/ขาด'),
      {
        text: fmtSign(moneyTotal),
        fontSize: NUMBER_FONT_SIZE,
        bold: true,
        alignment: 'right',
        //color: signColor(moneyTotal),
        border: [false, true, false, false]
      }
    ])

    return body
  }

  getGoldLossSection() {
    const goldLossPrice = Number(this.data.goldLossPrice ?? 0)
    return {
      margin: [0, 8, 0, 0],
      stack: [
        {
          columns: [
            { text: 'คำนวณ Gold Loss', bold: true, fontSize: 10 },
            {
              text: `ราคาทอง: ${goldLossPrice.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} บาท/กรัม`,
              alignment: 'right',
              fontSize: 9
            }
          ],
          margin: [0, 0, 0, 3]
        },
        {
          fontSize: 8,
          table: {
            headerRows: 1,
            widths: [168, 42, 42, 46, 36, 48, 62, 58],
            body: this.buildGoldLossBody()
          }
        }
      ]
    }
  }

  getSignatureSection() {
    return {
      table: {
        widths: ['*', 120, 10, 120],
        body: [
          [
            { stack: [{ text: 'หมายเหตุ', style: 'boldText' }] },
            { stack: [{ text: 'ผู้รับ', style: 'boldText' }] },
            {},
            { stack: [{ text: 'ผู้ส่ง', style: 'boldText' }] }
          ],
          [
            { stack: [{ text: '', style: 'boldText' }] },
            {
              stack: [{ text: '', style: 'boldText' }],
              border: [true, true, true, true],
              margin: [0, 0, 0, 20]
            },
            {},
            {
              stack: [{ text: '', style: 'boldText' }],
              border: [true, true, true, true]
            }
          ]
        ]
      },
      layout: {
        defaultBorder: false
      }
    }
  }

  setTablePriceTitle(text) {
    return {
      text,
      border: [false, false, false, true]
    }
  }

  setTablePriceTitleTextRight(text) {
    return {
      text,
      fontSize: 8,
      alignment: 'right',
      border: [false, false, false, true]
    }
  }

  setTablePriceRow(text) {
    return {
      text,
      border: [false, false, false, false]
    }
  }

  setTablePriceRowTextRight(text) {
    return {
      text,
      fontSize: NUMBER_FONT_SIZE,
      alignment: 'right',
      border: [false, false, false, false]
    }
  }

  setTablePriceFooter(text) {
    return {
      text,
      bold: true,
      border: [false, true, false, false]
    }
  }

  setTablePriceFooterTextRight(text) {
    return {
      text,
      fontSize: NUMBER_FONT_SIZE,
      bold: true,
      alignment: 'right',
      border: [false, true, false, false]
    }
  }

  getDocDefinition() {
    // แสดง Gold Loss section เฉพาะเมื่อบันทึกข้อมูลครบทั้งคู่:
    // 1) ราคาทองมีค่า > 0  2) มีแถวที่กรอก %loss > 0 แล้ว
    const hasGoldLoss =
      Number(this.data.goldLossPrice ?? 0) > 0 &&
      this.data.values.some((v) => Number(v.lossPercent ?? 0) > 0)

    return {
      pageSize: {
        width: 595.28,
        height: 'auto'
      },
      pageMargins: [10, 10, 10, 10],

      content: [
        this.getHeaderContent(),
        {
          ...this.getSubHeaderContent(),
          margin: [0, 0, 0, 2]
        },
        {
          ...this.getMainContentTable(),
          margin: [0, 0, 0, 2]
        },
        ...(hasGoldLoss ? [this.getGoldLossSection()] : []),
        this.getSignatureSection()
      ],

      defaultStyle: {
        font: PDF_FONT_DOT_MATRIX,
        fontSize: 8 // ลดขนาด font ลงเล็กน้อย
      },

      styles: {
        title: {
          fontSize: 8, // ลดขนาด font ลง
          margin: [0, 1, 0, 1] // ลด margin
        },
        desc: {
          fontSize: 8, // ลดขนาด font ลง
          margin: [0, 1, 0, 1] // ลด margin
        },
        boldText: { bold: true, fontSize: 8 }
      }
    }
  }

  generatePDF() {
    try {
      const pdfMake = initPdfMake()
      const docDefinition = this.getDocDefinition()
      return pdfMake.createPdf(docDefinition)
    } catch (error) {
      console.error('Error generating PDF:', error)
      throw error
    }
  }
}
