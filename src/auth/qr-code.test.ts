import { describe, expect, it } from 'vitest'
import QRCode from 'qrcode'

describe('QR Code de indicação', () => {
  it('gera uma matriz e uma imagem PNG para o link real', async () => {
    const value = 'https://docmotor.online/ref0101'
    const qr = QRCode.create(value, { errorCorrectionLevel: 'M' })
    const dataUrl = await QRCode.toDataURL(value, { errorCorrectionLevel: 'M' })
    expect(qr.modules.size).toBeGreaterThan(0)
    expect(qr.modules.data.some(Boolean)).toBe(true)
    expect(dataUrl).toMatch(/^data:image\/png;base64,/) 
  })
})
