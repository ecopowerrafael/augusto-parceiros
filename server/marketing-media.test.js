/* global Buffer */
import { describe, expect, it } from 'vitest'
import sharp from 'sharp'
import QRCode from 'qrcode'
import jsQR from 'jsqr'
import { mediaFilename, parseQr, qrFromStored, readMetadata } from './marketing-media.js'

const png1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')

describe('marketing media validation', () => {
  it('accepts a complete PNG and detects its dimensions', () => {
    expect(readMetadata(png1x1, 'image/png')).toMatchObject({ type: 'image/png', width: 1, height: 1 })
  })

  it('rejects invalid signatures even with an allowed MIME', () => {
    expect(() => readMetadata(Buffer.from('not-an-image'), 'image/png')).toThrow('MARKETING_MEDIA_SIGNATURE_INVALID')
  })

  it('keeps QR coordinates in the original top-left pixel space', () => {
    expect(parseQr({ x: 610, y: 975, width: 355, height: 355 }, 1055, 1491)).toEqual({ x: 610, y: 975, width: 355, height: 355 })
    expect(() => parseQr({ x: 900, y: 975, width: 355, height: 355 }, 1055, 1491)).toThrow('MARKETING_MEDIA_QR_OUT_OF_BOUNDS')
  })

  it('normalizes legacy QR strings and objects without changing pixel coordinates', () => {
    const expected = { x: 610, y: 975, width: 355, height: 355 }
    expect(qrFromStored(JSON.stringify(expected), 1055, 1491)).toEqual(expected)
    expect(qrFromStored(expected, 1055, 1491)).toEqual(expected)
    expect(mediaFilename({ title: 'Arte José & Veículo', mime_type: 'image/jpeg' })).toBe('arte-jose-veiculo.jpg')
  })

  it('decodes the composed QR independently at the official 1055x1491 coordinates', async () => {
    const target = 'https://despachante.autos/rep1001/cliente'
    const svg = await QRCode.toString(target, { type: 'svg', margin: 2, errorCorrectionLevel: 'H' })
    const qr = await sharp(Buffer.from(svg)).resize(355, 355, { fit: 'fill' }).png().toBuffer()
    const composed = await sharp({ create: { width: 1055, height: 1491, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } }).composite([{ input: qr, left: 610, top: 975 }]).png().toBuffer()
    const raw = await sharp(composed).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    const decoded = jsQR(new Uint8ClampedArray(raw.data), raw.info.width, raw.info.height)
    expect(decoded?.data).toBe(target)
  })
})
