// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MobileBottomSheet, MobileOrderTimeline, MobilePriceSummary, MobileServiceCard } from './DesignSystem'

describe('composições mobile compartilhadas', () => {
  it('mantém cartões, resumo monetário e timeline sem duplicar estado', () => {
    render(<><MobileServiceCard>Cadastro de motor</MobileServiceCard><MobilePriceSummary amount="R$ 1.275,80" /><MobileOrderTimeline items={[{ label: 'Pagamento', complete: true }, { label: 'Documentos' }]} /></>)
    expect(screen.getByText('Cadastro de motor')).toBeTruthy()
    expect(screen.getByText('R$ 1.275,80')).toBeTruthy()
    expect(screen.getByRole('list', { name: 'Andamento do pedido' }).textContent).toContain('Pagamento')
  })

  it('apresenta o bottom sheet somente quando aberto e fecha no backdrop', () => {
    const onClose = vi.fn()
    const { rerender } = render(<MobileBottomSheet title="Formas de pagamento" open={false} onClose={onClose}>Pix</MobileBottomSheet>)
    expect(screen.queryByRole('dialog', { name: 'Formas de pagamento' })).toBeNull()
    rerender(<MobileBottomSheet title="Formas de pagamento" open onClose={onClose}>Pix</MobileBottomSheet>)
    expect(screen.getByRole('dialog', { name: 'Formas de pagamento' })).toBeTruthy()
    screen.getByRole('button', { name: 'Fechar' }).click()
    expect(onClose).toHaveBeenCalledOnce()
  })
})
