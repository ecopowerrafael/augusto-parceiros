import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'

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
