# Jewelry UI

Frontend ของระบบจัดการการผลิตเครื่องประดับ (Vue 3 + Vite)

## คำสั่ง

ก่อนรันครั้งแรก ให้คัดลอก `.env.example` เป็น `.env` แล้วตั้งค่า

```bash
npm ci          # ติดตั้ง dependencies
npm run dev     # dev server ที่ port 2002
npm run build   # build สำหรับ production
```

## Deploy

ใช้ Azure Static Web Apps — deploy อัตโนมัติเมื่อ push branch `release`
(`.github/workflows/azure-static-web-apps-blue-field-0f7a40f00.yml`)

## เพิ่มเติม

แนวทางการพัฒนาดูที่ [CLAUDE.md](CLAUDE.md)
