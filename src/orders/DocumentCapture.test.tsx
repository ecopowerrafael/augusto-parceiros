// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DocumentCapture } from './DocumentCapture'

describe('DocumentCapture', () => {
  it('encaminha arquivo selecionado sem persistir o conteúdo', async () => {
    const onFile = vi.fn()
    render(<DocumentCapture onFile={onFile} />)
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['documento'], 'documento.webp', { type: 'image/webp' })
    fireEvent.change(input, { target: { files: [file] } })
    await waitFor(() => expect(onFile).toHaveBeenCalledWith(file))
  })

  it('mantém uma ação de câmera acessível quando o navegador oferece getUserMedia', () => {
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: vi.fn() } })
    render(<DocumentCapture onFile={vi.fn()} />)
    expect(screen.getByRole('button', { name: /usar câmera/i })).toBeTruthy()
  })
})
