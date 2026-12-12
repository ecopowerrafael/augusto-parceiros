/* global Buffer */
import { describe, expect, it } from 'vitest'
import { parseQr, readMetadata } from './marketing-media.js'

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
})
