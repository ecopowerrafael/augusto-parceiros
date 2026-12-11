import { useEffect, useState } from 'react'
import { BrandLogo } from '../components/BrandLogo'
import { useBrand } from '../brand/BrandProvider'

type LegalDocument = { title: string; version: string; content: string }

export function LegalPage({ kind }: { kind: 'terms' | 'privacy' }) {
  const { brand } = useBrand()
  const [document, setDocument] = useState<LegalDocument | null>(null)
  const [error, setError] = useState('Carregando documento…')
  useEffect(() => { void fetch(`/api/legal/${kind}`).then((response) => response.ok ? response.json() as Promise<LegalDocument> : Promise.reject(new Error('Não foi possível carregar o documento.'))).then(setDocument).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Não foi possível carregar o documento.')) }, [kind])
  return <main className="legal-page"><header className="legal-header"><a href="/" aria-label={`${brand.siteName}, início`}><BrandLogo /></a><a href="/servicos">Voltar para serviços</a></header><article className="legal-content">{document ? <><p className="commercial-eyebrow">DOCUMENTO OFICIAL</p><h1>{document.title}</h1><p className="legal-version">Versão: {document.version}</p>{document.content.split('\n\n').map((block) => { const [heading, ...body] = block.split('\n'); return /^\d+\./.test(heading) ? <section key={block}><h2>{heading}</h2>{body.length > 0 && <p>{body.join('\n')}</p>}</section> : <p key={block}>{block}</p> })}</> : <p role="status">{error}</p>}</article></main>
}
