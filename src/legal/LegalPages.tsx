import { useEffect, useState } from 'react'
import { BrandLogo } from '../components/BrandLogo'

type LegalDocument = { title: string; version: string; sections: Array<[string, string]> }

export function LegalPage({ kind }: { kind: 'terms' | 'privacy' }) {
  const [document, setDocument] = useState<LegalDocument | null>(null)
  const [error, setError] = useState('Carregando documento…')
  useEffect(() => { void fetch(`/api/legal/${kind}`).then((response) => response.ok ? response.json() as Promise<LegalDocument> : Promise.reject(new Error('Não foi possível carregar o documento.'))).then(setDocument).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Não foi possível carregar o documento.')) }, [kind])
  return <main className="legal-page"><header className="legal-header"><a href="/" aria-label="Doc Motor, início"><BrandLogo /></a><a href="/servicos">Voltar para serviços</a></header><article className="legal-content">{document ? <><p className="commercial-eyebrow">DOCUMENTO OFICIAL</p><h1>{document.title}</h1><p className="legal-version">Versão: {document.version}</p>{document.sections.map(([heading, body]) => <section key={heading}><h2>{heading}</h2>{body.split('\n\n').map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</section>)}</> : <p role="status">{error}</p>}</article></main>
}
