import { useEffect, useState, type ChangeEvent } from 'react'
import { api, upload } from './api'
import { DEFAULT_BRAND, useBrand, type BrandConfig } from '../brand/BrandProvider'
import { allowsEditorial, despachanteOnlyRoutes, isDespachanteSeo, seoInstallation, seoPage, seoRoutes, type SeoPage } from '../brand/seo'

const tabs = ['Identidade', 'Início', 'Banners', 'Contato', 'PWA', 'SEO', 'Identidade comercial']
type AssetKey = 'logoPrimary' | 'logoDark' | 'logoFooter' | 'heroDesktop' | 'heroMobile' | 'footerBanner' | 'favicon' | 'pwaIcon' | 'pwaIconMaskable' | 'socialImage'
type AssetDefinition = { key: AssetKey; label: string; recommended: string; help: string }
const assets: AssetDefinition[] = [
  { key: 'logoPrimary', label: 'Logo principal', recommended: '1200 × 400 px', help: 'Usada no cabeçalho claro e na identidade principal.' },
  { key: 'logoDark', label: 'Logo para fundo escuro', recommended: '1200 × 400 px', help: 'Versão com contraste para navegação escura.' },
  { key: 'logoFooter', label: 'Logo de rodapé', recommended: '900 × 300 px', help: 'Versão compacta para o rodapé institucional.' },
  { key: 'heroDesktop', label: 'Banner Hero desktop', recommended: '1920 × 720 px', help: 'Imagem ampla para telas grandes.' },
  { key: 'heroMobile', label: 'Banner Hero mobile', recommended: '900 × 1200 px', help: 'Recorte vertical para celulares.' },
  { key: 'footerBanner', label: 'Banner de rodapé', recommended: '1600 × 400 px', help: 'Banner institucional inferior.' },
  { key: 'favicon', label: 'Favicon', recommended: '32 × 32 px', help: 'Ícone da aba do navegador.' },
  { key: 'pwaIcon', label: 'Ícone PWA', recommended: '192 × 192 px', help: 'Ícone principal da instalação.' },
  { key: 'pwaIconMaskable', label: 'Ícone PWA adaptável', recommended: '192 × 192 px', help: 'Ícone com área segura para máscaras.' },
  { key: 'socialImage', label: 'Imagem de compartilhamento SEO', recommended: '1200 × 630 px', help: 'Imagem usada em compartilhamentos.' },
]
const copy = (brand: BrandConfig) => JSON.parse(JSON.stringify(brand)) as BrandConfig

function Field({ label, value, onChange, type = 'text', required = true, placeholder, multiline = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; placeholder?: string; multiline?: boolean }) {
  return <label className="auth-field"><span>{label}</span>{multiline ? <textarea value={value} required={required} placeholder={placeholder} rows={3} onChange={(event) => onChange(event.target.value)} /> : <input type={type} value={value} required={required} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />}</label>
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="brand-color-field"><span>{label}</span><div><input type="color" value={value} onChange={(event) => onChange(event.target.value)} /><input aria-label={`${label} em hexadecimal`} value={value} onChange={(event) => onChange(event.target.value)} /></div></label>
}

function AssetCard({ asset, value, disabled, onUpload, onRemove, onRestore, onReuse }: { asset: AssetDefinition; value: string; disabled: boolean; onUpload: (event: ChangeEvent<HTMLInputElement>) => void; onRemove: () => void; onRestore: () => void; onReuse?: () => void }) {
  const isBanner = ['heroDesktop', 'heroMobile', 'footerBanner'].includes(asset.key)
  const acceptedTypes = asset.key === 'socialImage' ? 'image/png,image/jpeg' : 'image/png,image/jpeg,image/webp'
  return <article className={`brand-asset-card brand-asset-${asset.key}${isBanner ? ' brand-banner-card' : ''}`} data-asset-slot={asset.key}><div className="brand-asset-preview">{value ? <img src={value} alt={`Prévia: ${asset.label}`} /> : <span>Sem imagem configurada</span>}</div><div className="brand-asset-content"><div><strong>{asset.label}</strong><small>Recomendado: {asset.recommended}</small><small>{asset.help}</small></div><label className="brand-upload-button"><span>{value ? 'Substituir imagem' : 'Enviar imagem'}</span><input type="file" accept={acceptedTypes} onChange={onUpload} disabled={disabled} /></label><div className="brand-asset-actions"><button type="button" className="auth-button auth-secondary" onClick={onRemove} disabled={disabled || !value}>Remover</button><button type="button" className="auth-button auth-secondary" onClick={onRestore} disabled={disabled}>Restaurar padrão</button>{onReuse && <button type="button" className="auth-button auth-secondary" onClick={onReuse} disabled={disabled}>Usar logo principal</button>}</div></div></article>
}

function SeoPageEditor({ draft, onChange }: { draft: BrandConfig; onChange: (path: string, page: SeoPage | undefined) => void }) {
  const [path, setPath] = useState('/')
  const installation = seoInstallation()
  const paths = Object.entries(seoRoutes).filter(([route]) => isDespachanteSeo() || !despachanteOnlyRoutes.has(route))
  const editorial = allowsEditorial(path)
  const page = seoPage(draft, path)
  const hasOverrides = Boolean(draft.seo.pages?.[path])
  const origin = installation?.seo?.publicBaseUrl || window.location.origin
  const title = page.title || (path === '/' ? draft.seo.title : `${seoRoutes[path as keyof typeof seoRoutes]} | ${draft.siteName}`)
  const description = page.description || draft.seo.description
  const faq = page.faq || []
  const update = (changes: Partial<SeoPage>) => onChange(path, { ...draft.seo.pages?.[path], ...changes })
  const updateFaq = (index: number, changes: Partial<(typeof faq)[number]>) => update({
    faq: faq.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item),
  })
  const editValue = (key: 'title' | 'description' | 'h1' | 'subtitle') => draft.seo.pages?.[path]?.[key] ?? page[key] ?? ''

  return <section className="brand-seo-editor">
    <h3>SEO por página</h3>
    <label className="auth-field"><span>Página</span><select value={path} onChange={(event) => setPath(event.target.value)}>
      {paths.map(([route, label]) => <option key={route} value={route}>{label}</option>)}
    </select></label>
    <div className="auth-grid">
      <Field label="Título da página" value={editValue('title')} placeholder={title} required={false} onChange={(value) => update({ title: value })} />
      <Field label="Meta description" value={editValue('description')} placeholder={description} required={false} multiline onChange={(value) => update({ description: value })} />
      {editorial && <>
        <Field label="Título visível (H1)" value={editValue('h1')} placeholder="Usar padrão da página" required={false} onChange={(value) => update({ h1: value })} />
        <Field label="Subtítulo" value={editValue('subtitle')} placeholder="Usar padrão da página" required={false} onChange={(value) => update({ subtitle: value })} />
      </>}
    </div>
    {editorial && <><Field label="Conteúdo editorial" value={page.body ?? ''} multiline required={false} onChange={(value) => update({ body: value })} />
    <fieldset className="brand-seo-faq"><legend>Perguntas frequentes</legend>
      {faq.map(({ question, answer }, index) => <div className="auth-grid" key={index}>
        <Field label={`Pergunta ${index + 1}`} value={question} required={false} onChange={(value) => updateFaq(index, { question: value })} />
        <Field label={`Resposta ${index + 1}`} value={answer} multiline required={false} onChange={(value) => updateFaq(index, { answer: value })} />
        <button className="auth-button auth-secondary" type="button" onClick={() => update({ faq: faq.filter((_, itemIndex) => itemIndex !== index) })}>Remover pergunta</button>
      </div>)}
      <button className="auth-button auth-secondary" type="button" disabled={faq.length >= 12} onClick={() => update({ faq: [...faq, { question: '', answer: '' }] })}>Adicionar pergunta</button>
    </fieldset></>}
    <label><input type="checkbox" checked={page.indexable === true} disabled={path === '/cadastro-parceiro'} onChange={(event) => update({ indexable: event.target.checked })} /> Permitir indexação desta página</label>
    {!installation?.allowIndexing && <p className="auth-muted">A indexação global está desativada. A preferência da página só terá efeito quando o ambiente permitir.</p>}
    <div className="brand-seo-preview" aria-label="Prévia do resultado no Google">
      <h4>Prévia do resultado no Google</h4>
      <small>{new URL(path, origin).href}</small>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
    <button className="auth-button auth-secondary" type="button" disabled={!hasOverrides} onClick={() => onChange(path, undefined)}>Restaurar padrão da página</button>
  </section>
}

export function BrandCustomizationPage() {
  const { brand: published } = useBrand()
  const [draft, setDraft] = useState(copy(published))
  const [activeTab, setActiveTab] = useState(tabs[0])
  const [message, setMessage] = useState('Carregando configuração publicada…')
  const [busy, setBusy] = useState(false)
  const [draftId, setDraftId] = useState('')
  const [dirty, setDirty] = useState(false)
  const updateSeoPage = (path: string, page: SeoPage | undefined) => {
    setDirty(true)
    setDraft((current) => {
      const pages = { ...current.seo.pages }
      if (page) pages[path] = page
      else delete pages[path]
      return { ...current, seo: { ...current.seo, pages } }
    })
  }
  useEffect(() => { void api<{ published?: { config_json: BrandConfig }; drafts?: Array<{ id: string; config_json: BrandConfig }> }>('/api/admin/brand-config').then((result) => { const saved = result.drafts?.[0]; if (saved?.config_json) { setDraft(copy(saved.config_json)); setDraftId(saved.id); setMessage('Rascunho carregado. Revise a prévia antes de publicar.') } else if (result.published?.config_json) { setDraft(copy(result.published.config_json)); setMessage('Configuração publicada carregada. Salve um rascunho antes de publicar.') } }).catch((error) => setMessage(error instanceof Error ? error.message : 'A Migration 035 ainda não está disponível.')) }, [])
  const update = (path: string, value: string) => {
    setDirty(true)
    setDraft((current) => { const next = copy(current); const keys = path.split('.'); let cursor = next as unknown as Record<string, unknown>; keys.slice(0, -1).forEach((key) => { cursor[key] = { ...(cursor[key] as Record<string, unknown>) }; cursor = cursor[key] as Record<string, unknown> }); cursor[keys[keys.length - 1]] = value; return next })
  }
  const saveDraft = async () => { setBusy(true); try { const result = await api<{ id: string; config: BrandConfig }>('/api/admin/brand-config/draft', { method: 'PUT', body: JSON.stringify({ config: draft }) }); setDraft(result.config); setDraftId(result.id); setDirty(false); setMessage('Rascunho salvo. Revise a prévia antes de publicar.') } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível salvar o rascunho.') } finally { setBusy(false) } }
  const publish = async () => { if (!draftId || dirty) { setMessage('Salve o rascunho antes de publicar.'); return } setBusy(true); try { await api(`/api/admin/brand-config/${encodeURIComponent(draftId)}/publish`, { method: 'POST' }); window.location.reload() } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível publicar a identidade.') } finally { setBusy(false) } }
  const onAsset = async (asset: AssetDefinition, event: ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; if (!file) return; setBusy(true); try { const result = await upload<{ path: string }>(`/api/admin/brand-config/assets?slot=${encodeURIComponent(asset.key)}`, file); update(asset.key, result.path); setMessage(`${asset.label} enviado. Salve o rascunho para associá-lo à próxima versão.`) } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível enviar a imagem.') } finally { setBusy(false); event.target.value = '' } }
  const assetCards = (keys: AssetKey[], className = '') => <div className={`brand-asset-grid${className ? ` ${className}` : ''}`}>{keys.map((key) => { const asset = assets.find((item) => item.key === key)!; const canReuseLogo = asset.key === 'logoDark' || asset.key === 'logoFooter'; return <AssetCard key={asset.key} asset={asset} value={String(draft[asset.key] || '')} disabled={busy} onUpload={(event) => void onAsset(asset, event)} onRemove={() => update(asset.key, '')} onRestore={() => update(asset.key, DEFAULT_BRAND[asset.key])} onReuse={canReuseLogo ? () => update(asset.key, draft.logoPrimary) : undefined} /> })}</div>
  return <section className="brand-customization-page"><div className="dashboard-card"><p className="auth-kicker">PERSONALIZAÇÃO DO SITE</p><h2>Identidade por instalação</h2><p className="auth-muted">Assets institucionais são isolados por instalação, validados no servidor e mantidos fora dos documentos privados. Novos uploads aceitam PNG, JPEG e WebP até 5 MB.</p><div className="brand-config-tabs" role="tablist">{tabs.map((tab) => <button key={tab} className={activeTab === tab ? 'is-active' : ''} type="button" onClick={() => setActiveTab(tab)}>{tab}</button>)}</div>
    {activeTab === 'Identidade' && <><div className="auth-grid"><Field label="Nome do site" value={draft.publicSiteName || draft.siteName} onChange={(value) => update('publicSiteName', value)} /><Field label="Marca comercial" value={draft.siteName} onChange={(value) => update('siteName', value)} /><Field label="Nome curto" value={draft.shortName} onChange={(value) => update('shortName', value)} /><Field label="Slogan" value={draft.slogan} onChange={(value) => update('slogan', value)} /><Field label="Descrição pública" value={draft.description} onChange={(value) => update('description', value)} /><ColorField label="Cor primária" value={draft.colors.primary} onChange={(value) => update('colors.primary', value)} /><ColorField label="Cor secundária" value={draft.colors.secondary} onChange={(value) => update('colors.secondary', value)} /></div>{assetCards(['logoPrimary', 'logoDark', 'logoFooter'])}</>}
    {activeTab === 'Início' && <div className="auth-grid"><Field label="Título da home" value={draft.home.title} onChange={(value) => update('home.title', value)} /><Field label="Texto de destaque (opcional)" required={false} placeholder="Deixe vazio para ocultar" value={draft.home.highlightText || ''} onChange={(value) => update('home.highlightText', value)} /><Field label="Subtítulo da home" value={draft.home.subtitle} onChange={(value) => update('home.subtitle', value)} /><Field label="Texto do CTA" value={draft.home.ctaLabel} onChange={(value) => update('home.ctaLabel', value)} /><Field label="Destino interno do CTA" value={draft.home.ctaPath} onChange={(value) => update('home.ctaPath', value)} /></div>}
    {activeTab === 'Banners' && assetCards(['heroDesktop', 'heroMobile', 'footerBanner'], 'brand-banner-grid')}
    {activeTab === 'Contato' && <div className="auth-grid"><Field label="Nome institucional" value={draft.contact.companyName} onChange={(value) => update('contact.companyName', value)} /><Field label="WhatsApp" required={false} value={draft.contact.whatsapp} onChange={(value) => update('contact.whatsapp', value)} /><Field label="E-mail" type="email" required={false} value={draft.contact.email} onChange={(value) => update('contact.email', value)} /></div>}
    {activeTab === 'PWA' && <><div className="auth-grid"><Field label="Nome instalado" value={draft.pwa.name} onChange={(value) => update('pwa.name', value)} /><Field label="Nome curto instalado" value={draft.pwa.shortName} onChange={(value) => update('pwa.shortName', value)} /><ColorField label="Cor do tema" value={draft.pwa.themeColor} onChange={(value) => update('pwa.themeColor', value)} /><ColorField label="Cor de fundo" value={draft.pwa.backgroundColor} onChange={(value) => update('pwa.backgroundColor', value)} /></div>{assetCards(['favicon', 'pwaIcon', 'pwaIconMaskable'])}</>}
    {activeTab === 'SEO' && <><div className="auth-grid"><Field label="Título SEO" value={draft.seo.title} onChange={(value) => update('seo.title', value)} /><Field label="Descrição SEO" value={draft.seo.description} multiline onChange={(value) => update('seo.description', value)} /><Field label="Título de compartilhamento" value={draft.seo.shareTitle || draft.seo.title} onChange={(value) => update('seo.shareTitle', value)} /><Field label="Descrição de compartilhamento" value={draft.seo.shareDescription || draft.seo.description} multiline onChange={(value) => update('seo.shareDescription', value)} /></div>{assetCards(['socialImage'])}<SeoPageEditor draft={draft} onChange={updateSeoPage} /></>}
    {activeTab === 'Identidade comercial' && <div className="dashboard-notice">A identidade comercial reutiliza os tokens institucionais publicados e não altera preços, regras, pagamentos ou documentos históricos.</div>}
    <div className="brand-config-previews"><div className="brand-config-preview brand-preview-desktop" aria-label="Prévia desktop"><img src={draft.logoPrimary} alt="Prévia do logotipo" /><div><strong>{draft.siteName}</strong><span>{draft.slogan}</span></div><a href={draft.home.ctaPath}>{draft.home.ctaLabel}</a></div><div className="brand-config-preview brand-preview-mobile" aria-label="Prévia mobile"><img src={draft.logoPrimary} alt="Prévia do logotipo mobile" /><strong>{draft.shortName}</strong><span>{draft.home.title}</span></div></div><div className="builder-inline"><button className="auth-button" type="button" onClick={() => void saveDraft()} disabled={busy}>Salvar rascunho</button><button className="auth-button auth-secondary" type="button" onClick={() => void publish()} disabled={busy || dirty || !draftId}>Publicar configuração</button></div>{message && <p className="auth-muted" role="status">{message}</p>}</div></section>
}
