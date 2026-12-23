import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/services/alert/sweetAlerts.js', () => ({ warning: vi.fn() }))

import BarcodeButtonGeneric from './BarcodeButtonGeneric.vue'

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

const BarcodeStub = {
  name: 'BarcodeGeneric',
  methods: { toPngDataUrl: () => Promise.resolve(PNG) },
  template: '<div />'
}

const printFromButton = async (value) => {
  const wrapper = mount(BarcodeButtonGeneric, {
    props: { value },
    global: {
      mocks: { $t: (key) => key },
      stubs: {
        modal: { template: '<div><slot name="content" /></div>' },
        BarcodeGeneric: BarcodeStub,
        ButtonGeneric: true
      }
    }
  })
  // happy-dom โหลด data URL ทันทีที่ตั้ง src จึงต้อง mock ตั้งแต่ตอน append iframe และยิง onload/onerror เอง
  const append = document.body.appendChild.bind(document.body)
  vi.spyOn(document.body, 'appendChild').mockImplementation((node) => {
    append(node)
    if (node.tagName === 'IFRAME') {
      const frame = node.contentWindow
      frame.focus = vi.fn()
      frame.print = vi.fn()
      Object.defineProperty(frame.HTMLImageElement.prototype, 'src', {
        configurable: true,
        get() {
          return this.getAttribute('data-src')
        },
        set(url) {
          this.setAttribute('data-src', url)
        }
      })
    }
    return node
  })

  await wrapper.vm.onPrint()

  const iframe = document.body.querySelector('iframe')
  const win = iframe.contentWindow
  const img = win.document.getElementById('barcode-print-img')
  return { iframe, win, img }
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('BarcodeButtonGeneric print', () => {
  it('treats the value as text only, never as markup in the print document', async () => {
    const value = '</title><img src=x onerror=alert(1)><script>alert(1)</script>'
    const { win } = await printFromButton(value)
    const images = win.document.querySelectorAll('img')
    expect(images).toHaveLength(1)
    expect(images[0].id).toBe('barcode-print-img')
    expect(win.document.querySelectorAll('script')).toHaveLength(0)
    expect(win.document.title).toBe(value)
  })

  it('prints once after the image loads and removes the iframe after printing', async () => {
    vi.useFakeTimers()
    const { iframe, win, img } = await printFromButton('DK20H015')
    expect(img.src).toBe(PNG)
    expect(win.print).not.toHaveBeenCalled()

    img.onload()
    expect(win.print).toHaveBeenCalledTimes(1)
    expect(iframe.isConnected).toBe(true)

    win.onafterprint()
    expect(iframe.isConnected).toBe(false)
  })

  it('removes the iframe without printing when the image fails to load', async () => {
    const { iframe, win, img } = await printFromButton('DK20H015')
    img.onerror()
    expect(iframe.isConnected).toBe(false)
    expect(win.print).not.toHaveBeenCalled()
  })
})
