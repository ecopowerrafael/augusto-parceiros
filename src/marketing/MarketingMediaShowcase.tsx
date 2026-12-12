import { useEffect, useState } from 'react'
import { ArrowUpRight, Image } from 'lucide-react'

type MarketingMediaItem = { id: string; title: string; thumbnailUrl?: string; width: number; height: number }

export function MarketingMediaShowcase({ destination = '/parceiro/midias-divulgacao' }: { destination?: string }) {
  const [items, setItems] = useState<MarketingMediaItem[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'empty'>('loading')
  useEffect(() => {
    let active = true
    void fetch('/api/marketing-media', { credentials: 'include' }).then(async (response) => {
      if (!response.ok) throw new Error('catalog-error')
      return response.json() as Promise<{ items?: MarketingMediaItem[] }>
    }).then((result) => {
      if (!active) return
      const published = Array.isArray(result.items) ? result.items : []
      setItems(published.slice(0, 3)); setState(published.length ? 'ready' : 'empty')
    }).catch(() => { if (active) setState('empty') })
    return () => { active = false }
  }, [])
  return <section className="partner-disclosure-card marketing-showcase" aria-labelledby="marketing-showcase-title"><div className="marketing-showcase-heading"><div><span className="dashboard-label">MATERIAIS DE DIVULGAÇÃO</span><h2 id="marketing-showcase-title">Artes prontas para compartilhar</h2><p className="auth-muted">Materiais publicados com QR personalizado para o seu vínculo.</p></div><Image size={22} aria-hidden="true" /></div>{state === 'loading' && <p className="auth-muted" role="status">Carregando materiais publicados…</p>}{state === 'empty' && <p className="auth-muted">Nenhuma mídia publicada está disponível para o seu perfil no momento.</p>}{state === 'ready' && <><p className="marketing-showcase-count"><strong>{items.length}</strong> {items.length === 1 ? 'mídia disponível' : 'mídias disponíveis'}</p><div className="marketing-showcase-grid">{items.map((item) => <article key={item.id} className="marketing-showcase-card">{item.thumbnailUrl ? <img src={item.thumbnailUrl} alt={`Prévia de ${item.title}`} /> : <div className="marketing-showcase-placeholder" aria-hidden="true"><Image size={20} /></div>}<strong>{item.title}</strong><small>{item.width}×{item.height}px</small></article>)}</div></>}<a className="auth-button auth-button-small auth-button-link marketing-showcase-cta" href={destination}>Acessar materiais de divulgação <ArrowUpRight size={15} aria-hidden="true" /></a></section>
}
