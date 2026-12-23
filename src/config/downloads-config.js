export const DOWNLOAD_ITEMS = [
  {
    id: 'print-bridge',
    icon: 'bi-printer',
    nameKey: 'view.downloads.printBridge.name',
    descKey: 'view.downloads.printBridge.desc',
    version: 'v2.5',
    sizeLabel: '~72 MB',
    os: 'Windows 64-bit',
    // เก็บไฟล์ที่ Azure Blob (container เดียวกับรูป — เปิด public read อยู่แล้ว)
    // repo bridge เป็น private ลูกค้าโหลดจาก GitHub Release ไม่ได้
    url: 'https://jewelrystore.blob.core.windows.net/jewelry-images/downloads/dk-print-bridge-v2.5.zip',
    // คำนวณจาก zip ในเครื่องก่อนอัป ห้ามเอาจากไฟล์ที่โหลดกลับมาจาก blob
    sha256: '8df54308064cd856639cf088719af57f6d47db2493de5375bad8e93a9addf964',
    hasManual: true,
    hasBridgeTest: true
  }
]
