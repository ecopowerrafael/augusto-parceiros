// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('qrcode', () => ({ default: { toDataURL: vi.fn().mockResolvedValue('data:image/png;base64,qr') } }))

import { PartnerDisclosurePage } from './AuthPages'

describe('central de divulgação do parceiro', () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); sessionStorage.clear() })

  it('usa o link persistido do parceiro e oferece QR, WhatsApp e textos copiáveis', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ referral: { referralCode: '0101', status: 'ACTIVE' }, csrfToken: 'csrf-1' }), { status: 200 }))
    render(<PartnerDisclosurePage user={{ id: 'partner-1', role: 'PARTNER', status: 'ACTIVE', name: 'Parceiro Doc', email: 'partner@example.com' }} />)
    await waitFor(() => expect(screen.getAllByText(`${window.location.origin}/ref0101`).length).toBeGreaterThan(0))
    expect(screen.getByRole('link', { name: 'WhatsApp' }).getAttribute('href')).toContain('wa.me')
    await waitFor(() => expect(screen.getByRole('img', { name: /QR Code do link/ })).toBeTruthy())
    expect(screen.getAllByRole('button', { name: 'Copiar texto' })).toHaveLength(4)
  })

  it('não apresenta link desativado como disponível', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ referral: { referralCode: '0101', status: 'INACTIVE' } }), { status: 200 }))
    render(<PartnerDisclosurePage user={{ id: 'partner-1', role: 'PARTNER', status: 'ACTIVE', name: 'Parceiro Doc', email: 'partner@example.com' }} />)
    await waitFor(() => expect(screen.getByText('Seu link de indicação está indisponível no momento.')).toBeTruthy())
    expect(screen.queryByText(`${window.location.origin}/ref0101`)).toBeNull()
  })
})
