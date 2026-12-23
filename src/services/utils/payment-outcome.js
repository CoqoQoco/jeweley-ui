// ได้ 4xx = server ปฏิเสธแน่นอน (รู้ผลแล้ว) · ไม่มี response หรือ 5xx = อาจบันทึกไปแล้ว ต้องลองใหม่ด้วย key เดิม
export function isPaymentOutcomeUnknown(err) {
  const status = err?.response?.status
  return !(status >= 400 && status < 500)
}
