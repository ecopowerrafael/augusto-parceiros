// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SmtpPanel } from './SmtpPanel'

describe('painel SMTP', () => {
  beforeEach(() => { sessionStorage.clear(); vi.restoreAllMocks() })
  afterEach(() => cleanup())

  it('envia a senha no cadastro inicial mesmo sem modo de edição anterior', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(JSON.stringify({ configured: false, host: '', port: 587, tlsMode: 'STARTTLS', passwordConfigured: false }), { status: 200, headers: { 'Content-Type': 'application/json' } })).mockResolvedValueOnce(new Response(JSON.stringify({ configured: true, passwordMasked: '********', passwordSource: 'database' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    render(<SmtpPanel />)
    await waitFor(() => expect(screen.getByText('A configuração SMTP está incompleta.')).toBeTruthy())
    fireEvent.change(screen.getByLabelText('Servidor SMTP'), { target: { value: 'smtp.hostinger.com' } })
    fireEvent.change(screen.getByLabelText('Porta'), { target: { value: '465' } })
    fireEvent.change(screen.getByLabelText('Segurança da conexão'), { target: { value: 'SSL_TLS' } })
    fireEvent.change(screen.getByLabelText('Usuário'), { target: { value: 'contato@docmotor.online' } })
    fireEvent.change(screen.getByLabelText('Nova senha SMTP'), { target: { value: 'senha-de-teste' } })
    fireEvent.change(screen.getByLabelText('E-mail remetente'), { target: { value: 'contato@docmotor.online' } })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar SMTP' }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
    const body = JSON.parse(String(fetchMock.mock.calls[1][1]?.body))
    expect(body.password).toBe('senha-de-teste')
    expect(body.secure).toBe(true)
  })

  it('permite cancelar alteração sem remover a credencial mascarada', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(JSON.stringify({ configured: true, host: 'smtp.hostinger.com', port: 465, tlsMode: 'SSL_TLS', passwordMasked: '********', passwordSource: 'database' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    render(<SmtpPanel />)
    await waitFor(() => expect(screen.getByText('Credencial configurada')).toBeTruthy())
    fireEvent.click(screen.getByRole('button', { name: 'Alterar credencial' }))
    expect(screen.getByLabelText('Nova senha SMTP')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar alteração' }))
    expect(screen.getByText('********')).toBeTruthy()
  })
})
