/* @vitest-environment jsdom */
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SuccessState } from './SuccessState'

describe('estado de sucesso premium', () => {
  beforeEach(() => sessionStorage.clear())
  afterEach(() => cleanup())

  it('celebra uma vez e reduz a apresentação em novas renderizações', () => {
    const props = { eventKey: 'pedido-1-pago', title: 'Pagamento confirmado', description: 'A próxima etapa já está disponível.' }
    const first = render(<SuccessState {...props} />)
    expect(first.container.querySelector('.success-confetti')).not.toBeNull()
    first.unmount()
    render(<SuccessState {...props} />)
    expect(screen.getByText('Pagamento confirmado').closest('.success-state')?.classList.contains('success-state-compact')).toBe(true)
  })
})
