/**
 * useSlipImage — mixin บีบรูปสลิปก่อนแนบ (ฟอร์มรับชำระเว็บ/มือถือ + มัดจำ)
 *
 * ระหว่าง compressingSlip ห้ามบันทึก และเมื่อ slipFailed ต้องถามก่อน ไม่งั้นรายการจะเข้าระบบโดยไม่มีสลิปแบบเงียบ ๆ
 */
import { confirmThenSubmit } from '@/composables/useConfirmSubmit.js'
import { compressImage } from '@/services/utils/image-compress.js'

export default {
  data() {
    return {
      compressedImage: null,
      compressingSlip: false,
      slipFailed: false,
      slipRound: 0
    }
  },

  methods: {
    clearSlip() {
      this.slipRound += 1
      this.compressedImage = null
      this.compressingSlip = false
      this.slipFailed = false
    },

    // ยืนยัน = ทิ้งสลิปที่ใช้ไม่ได้แล้วให้ proceed บันทึกต่อ
    confirmWithoutSlip(message, title, proceed) {
      confirmThenSubmit(
        message,
        title,
        () => {
          this.clearSlip()
          proceed()
        },
        { confirmText: this.$t('common.btn.confirm'), cancelText: this.$t('common.btn.cancel') }
      )
    },

    // คืน 'ok' | 'failed' | 'stale' (มีการเลือก/ล้างรูปใหม่ไปแล้ว ผลนี้ต้องทิ้ง)
    async compressSlip(file) {
      this.clearSlip()
      const round = this.slipRound
      this.compressingSlip = true

      try {
        const compressed = await compressImage(file)
        if (round !== this.slipRound) return 'stale'
        this.compressedImage = compressed
        this.compressingSlip = false
        return 'ok'
      } catch (err) {
        console.error(err)
        if (round !== this.slipRound) return 'stale'
        this.slipFailed = true
        this.compressingSlip = false
        return 'failed'
      }
    }
  }
}
