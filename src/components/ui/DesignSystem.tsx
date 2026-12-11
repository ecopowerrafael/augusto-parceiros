import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'
import { useIsMobile } from '../../mobile/components/MobileScreen'

type Tone = 'info' | 'success' | 'warning' | 'error' | 'neutral'

const toneLabels: Record<Tone, string> = {
  info: 'Informação',
  success: 'Concluído',
  warning: 'Atenção',
  error: 'Erro',
  neutral: 'Informação',
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return <header className="dm-page-header"><div>{eyebrow && <span className="dm-eyebrow">{eyebrow}</span>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{actions && <div className="dm-page-header-actions">{actions}</div>}</header>
}

export function SectionHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return <header className="dm-section-header"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{actions && <div className="dm-section-actions">{actions}</div>}</header>
}

export function MetricCard({ icon: Icon, label, value, context, tone = 'blue' }: { icon: LucideIcon; label: string; value: ReactNode; context?: string; tone?: 'blue' | 'green' | 'violet' | 'amber' }) {
  return <article className={`dm-metric-card dm-metric-${tone}`}><span className="dm-metric-icon"><Icon size={18} aria-hidden="true" /></span><span className="dm-metric-label">{label}</span><strong className="dm-metric-value">{value}</strong>{context && <small className="dm-metric-context">{context}</small>}</article>
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }) {
  return <button {...props} className={`dm-button dm-button-${variant} ${className}`.trim()} />
}

export function IconButton({ label, className = '', children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button {...props} className={`dm-icon-button ${className}`.trim()} aria-label={label} title={label}>{children}</button>
}

export function StatusBadge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`dm-status-badge dm-status-${tone}`} aria-label={`${toneLabels[tone]}: ${String(children)}`}>{children}</span>
}

export function Card({ className = '', id, children }: { className?: string; id?: string; children: ReactNode }) {
  return <section className={`dm-card ${className}`.trim()} id={id}>{children}</section>
}

export function FieldInput({ label, className = '', ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className={`dm-field ${className}`.trim()}><span>{label}</span><input {...props} /></label>
}

export function FieldSelect({ label, className = '', children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return <label className={`dm-field ${className}`.trim()}><span>{label}</span><select {...props}>{children}</select></label>
}

export function Checkbox({ label, className = '', ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className={`dm-checkbox ${className}`.trim()}><input {...props} type="checkbox" /><span>{label}</span></label>
}

export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  const safeTotal = Math.max(1, totalPages)
  return <nav className="dm-pagination" aria-label="Paginação"><Button variant="secondary" type="button" disabled={page <= 1} onClick={() => onChange(page - 1)}>Anterior</Button><span>Página {page} de {safeTotal}</span><Button variant="secondary" type="button" disabled={page >= safeTotal} onClick={() => onChange(page + 1)}>Próxima</Button></nav>
}

export function LoadingState({ label = 'Carregando informações…' }: { label?: string }) {
  return <div className="dm-state dm-loading-state" role="status" aria-live="polite"><span className="dm-spinner" aria-hidden="true" />{label}</div>
}

export function EmptyState({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return <div className="dm-state dm-empty-state"><strong>{title}</strong>{description && <p>{description}</p>}{children}</div>
}

export function ProgressStepper({ steps, current }: { steps: string[]; current: number }) {
  return <ol className="dm-progress-stepper" aria-label="Etapas do processo">{steps.map((step, index) => <li className={index <= current ? 'is-complete' : ''} key={step}><span>{index + 1}</span><strong>{step}</strong></li>)}</ol>
}

export function Toast({ tone = 'info', children }: { tone?: Tone; children: ReactNode }) {
  return <div className={`dm-toast dm-toast-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>{children}</div>
}

/**
 * Shared mobile compositions. These primitives deliberately contain no
 * business state: routes keep using their existing API clients and validators
 * and only opt into a consistent mobile presentation.
 */
export function MobileServiceShell({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`dm-mobile-shell ${className}`.trim()}>{children}</div>
}

export function MobileServiceCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <article className={`dm-mobile-service-card ${className}`.trim()}>{children}</article>
}

export function MobileStepHeader({ eyebrow, title, description, step, total }: { eyebrow?: string; title: string; description?: string; step?: number; total?: number }) {
  return <header className="dm-mobile-step-header"><div>{eyebrow && <span className="dm-eyebrow">{eyebrow}</span>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{step !== undefined && total !== undefined && <span className="dm-mobile-step-indicator">Etapa {step} de {total}</span>}</header>
}

export function MobileFormSection({ title, description, children, className = '' }: { title: string; description?: string; children: ReactNode; className?: string }) {
  return <section className={`dm-mobile-form-section ${className}`.trim()}><header><h2>{title}</h2>{description && <p>{description}</p>}</header>{children}</section>
}

export function MobileVehicleCard({ plate, model, details }: { plate?: string | null; model?: string | null; details?: ReactNode }) {
  return <section className="dm-mobile-vehicle-card" aria-label="Veículo selecionado"><span className="dm-mobile-vehicle-label">VEÍCULO</span><strong>{plate || 'Placa não informada'}</strong>{model && <span>{model}</span>}{details}</section>
}

export function MobilePriceSummary({ label = 'Valor total', amount, children }: { label?: string; amount: ReactNode; children?: ReactNode }) {
  return <section className="dm-mobile-price-summary" aria-label={label}><span>{label}</span><strong>{amount}</strong>{children}</section>
}

export function MobileBottomAction({ children, href, onClick, disabled = false, type = 'button' }: { children: ReactNode; href?: string; onClick?: () => void; disabled?: boolean; type?: 'button' | 'submit' | 'reset' }) {
  if (href) return <div className="dm-mobile-bottom-action"><a className="dm-button dm-button-primary" href={href} aria-disabled={disabled || undefined}>{children}</a></div>
  return <div className="dm-mobile-bottom-action"><button className="dm-button dm-button-primary" type={type} onClick={onClick} disabled={disabled}>{children}</button></div>
}

export function MobileStatusBadge({ children, tone = 'info' }: { children: ReactNode; tone?: Tone }) {
  return <span className={`dm-mobile-status-badge dm-status-${tone}`}>{children}</span>
}

export function MobilePaymentSelector({ children }: { children: ReactNode }) {
  return <div className="dm-mobile-payment-selector" role="group" aria-label="Formas de pagamento">{children}</div>
}

export function MobilePaymentStatus({ title, description, tone = 'info' }: { title: string; description?: string; tone?: Tone }) {
  return <section className={`dm-mobile-payment-status dm-status-${tone}`} role={tone === 'error' ? 'alert' : 'status'}><strong>{title}</strong>{description && <p>{description}</p>}</section>
}

export function MobileDocumentCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <article className={`dm-mobile-document-card ${className}`.trim()}>{children}</article>
}

export function MobileOrderTimeline({ items }: { items: Array<{ label: string; date?: string; complete?: boolean }> }) {
  return <ol className="dm-mobile-order-timeline" aria-label="Andamento do pedido">{items.map((item, index) => <li className={item.complete ? 'is-complete' : ''} key={`${item.label}-${index}`}><span aria-hidden="true">{item.complete ? '✓' : index + 1}</span><div><strong>{item.label}</strong>{item.date && <time>{item.date}</time>}</div></li>)}</ol>
}

export function MobileOrderCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <article className={`dm-mobile-order-card ${className}`.trim()}>{children}</article>
}

export function MobileBottomSheet({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  if (!open) return null
  return <div className="dm-mobile-sheet-backdrop" role="presentation" onClick={onClose}><section className="dm-mobile-bottom-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}><header><h2>{title}</h2><button type="button" onClick={onClose} aria-label="Fechar">×</button></header>{children}</section></div>
}

export function MobileServiceQuoteView({ title, description, backHref = '/servicos', children }: { title: string; description?: string; backHref?: string; children: ReactNode }) {
  const isMobile = useIsMobile()
  if (!isMobile) return <>{children}</>
  return <div className="mobile-experience mobile-quote-page"><header className="mobile-experience-header"><a href={backHref} aria-label="Voltar para serviços">‹</a><div><span>ORÇAMENTO DE SERVIÇO</span><strong>{title}</strong>{description && <small>{description}</small>}</div></header><main className="mobile-experience-content">{children}</main></div>
}

export function MobileQuoteResultView({ title, status, amount, children }: { title: string; status?: ReactNode; amount?: ReactNode; children: ReactNode }) {
  const isMobile = useIsMobile()
  if (!isMobile) return <>{children}</>
  return <div className="mobile-experience mobile-result-view"><header className="mobile-result-header"><div><span>RESULTADO DO SERVIÇO</span><h1>{title}</h1></div>{status && <div className="mobile-result-status">{status}</div>}</header>{amount && <div className="mobile-result-amount">{amount}</div>}<div className="mobile-result-content">{children}</div></div>
}

export function MobileContractReviewView({ title, children, mobile = true }: { title: string; children: ReactNode; mobile?: boolean }) {
  const isMobile = useIsMobile()
  if (!mobile || !isMobile) return <>{children}</>
  return <div className="mobile-experience mobile-contract-view"><header className="mobile-experience-header"><a href="/cliente" aria-label="Voltar para o painel">‹</a><div><span>CONTRATAÇÃO</span><strong>{title}</strong></div></header><main className="mobile-experience-content">{children}</main></div>
}

export function MobileCheckoutView({ title, order, children, mobile = true }: { title: string; order?: ReactNode; children: ReactNode; mobile?: boolean }) {
  const isMobile = useIsMobile()
  if (!mobile || !isMobile) return <>{children}</>
  return <div className="mobile-experience mobile-checkout-view"><header className="mobile-experience-header"><div><span>PAGAMENTO SEGURO</span><strong>{title}</strong>{order && <small>{order}</small>}</div></header><main className="mobile-experience-content">{children}</main></div>
}

export function MobilePaymentSuccessView({ title = 'Pagamento confirmado!', children }: { title?: string; children: ReactNode }) {
  return <section className="mobile-payment-success"><div className="mobile-payment-success-icon" aria-hidden="true">✓</div><h1>{title}</h1>{children}</section>
}

export function MobileOrderDetailsView({ title, order, children }: { title: string; order?: ReactNode; children: ReactNode }) {
  const isMobile = useIsMobile()
  if (!isMobile) return <>{children}</>
  return <div className="mobile-experience mobile-order-details-view"><header className="mobile-experience-header"><a href="/cliente" aria-label="Voltar para meus serviços">‹</a><div><span>ACOMPANHAMENTO</span><strong>{title}</strong>{order && <small>{order}</small>}</div></header><main className="mobile-experience-content">{children}</main></div>
}

export function MobileDocumentsView({ children }: { children: ReactNode }) {
  return <section className="mobile-documents-view" aria-label="Documentos do pedido">{children}</section>
}

export function MobileDocumentUploadSheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  return <MobileBottomSheet title="Adicionar documento" open={open} onClose={onClose}><p className="mobile-sheet-description">Escolha câmera, galeria ou arquivo. O documento permanece protegido no pedido.</p>{children}<button className="dm-button dm-button-secondary mobile-sheet-cancel" type="button" onClick={onClose}>Cancelar</button></MobileBottomSheet>
}
