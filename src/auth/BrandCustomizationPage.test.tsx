// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { DEFAULT_BRAND } from '../brand/BrandProvider'
import { api } from './api'
import { BrandCustomizationPage } from './BrandCustomizationPage'

vi.mock('./api', () => ({ api: vi.fn(), upload: vi.fn() }))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('edita SEO, FAQ e indexação de uma página sem sobrescrever o Open Graph ou as demais páginas', async () => {
  vi.stubGlobal('__DOC_MOTOR_CONFIG__', { seo: { preset: 'despachante', publicBaseUrl: 'https://despachante.autos' }, allowIndexing: false })
  const brand = {
    ...DEFAULT_BRAND,
    socialImage: '/media/brand/social.png',
    seo: { ...DEFAULT_BRAND.seo, shareTitle: 'Título social', pages: { '/': { title: 'Home publicada' } } },
  }
  vi.mocked(api).mockImplementation(async (_url, options) => options?.method === 'PUT'
    ? { id: 'novo-rascunho', config: JSON.parse(String(options.body)).config }
    : { drafts: [{ id: 'anterior', config_json: brand }] })
  render(<BrandCustomizationPage />)
  await screen.findByText(/Rascunho carregado/)
  fireEvent.click(screen.getByRole('button', { name: /^SEO$/ }))
  expect((screen.getByLabelText('Título de compartilhamento') as HTMLInputElement).value).toBe('Título social')
  expect(screen.queryByLabelText('Título visível (H1)')).toBeNull()
  expect(screen.queryByLabelText('Subtítulo')).toBeNull()
  expect(screen.queryByLabelText('Conteúdo editorial')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Adicionar pergunta' })).toBeNull()
  for (const route of ['/servicos', '/consultas', '/parceiros', '/cadastro-parceiro']) {
    fireEvent.change(screen.getByLabelText('Página'), { target: { value: route } })
    expect(screen.queryByLabelText('Título visível (H1)')).toBeNull()
  }
  fireEvent.change(screen.getByLabelText('Página'), { target: { value: '/despachante-online' } })
  fireEvent.change(screen.getByLabelText('Título da página'), { target: { value: 'Catálogo editorial' } })
  fireEvent.change(screen.getByLabelText('Título visível (H1)'), { target: { value: 'Escolha o serviço' } })
  fireEvent.click(screen.getByLabelText('Permitir indexação desta página'))
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar pergunta' }))
  fireEvent.change(screen.getByLabelText('Pergunta 3'), { target: { value: 'Como começar?' } })
  fireEvent.change(screen.getByLabelText('Resposta 3'), { target: { value: 'Consulte o catálogo.' } })
  expect(within(screen.getByLabelText('Prévia do resultado no Google')).getByText('Catálogo editorial')).toBeTruthy()
  const publish = screen.getByRole<HTMLButtonElement>('button', { name: 'Publicar configuração' })
  expect(publish.disabled).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
  await waitFor(() => expect(publish.disabled).toBe(false))
  const request = vi.mocked(api).mock.calls.find(([, options]) => options?.method === 'PUT')
  expect(JSON.parse(String(request?.[1]?.body)).config).toMatchObject({
    socialImage: brand.socialImage,
    seo: { shareTitle: 'Título social', pages: {
      '/': { title: 'Home publicada' },
      '/despachante-online': {
        title: 'Catálogo editorial', h1: 'Escolha o serviço', indexable: true,
        faq: expect.arrayContaining([{ question: 'Como começar?', answer: 'Consulte o catálogo.' }]),
      },
    } },
  })
})
