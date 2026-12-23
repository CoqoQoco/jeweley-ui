import { roundHalfUp } from '@/services/utils/money.js'

const toCents = (value) => Math.round(roundHalfUp(value, 2) * 100)

/**
 * ประเมินการรับเกินยอดค้างตามกติกาเดียวกับ Invoice/Payment/Create
 * เทียบเป็นสตางค์จำนวนเต็ม เพื่อให้ "110% พอดี" ผ่านตรงกับ decimal ฝั่ง server
 *
 * @param {{ total: number, received: number, amount: number }} o total = ยอดใบ, received = มัดจำ + รับแล้ว
 */
export function evaluateOverpay({ total, received, amount }) {
  const totalCents = toCents(total)
  const receivedCents = toCents(received)
  const amountCents = toCents(amount)

  return {
    isOver: amountCents > totalCents - receivedCents,
    exceedsLimit: (receivedCents + amountCents) * 10 > totalCents * 11,
    maxAmount: Math.max(0, Math.floor((totalCents * 11) / 10) - receivedCents) / 100
  }
}
