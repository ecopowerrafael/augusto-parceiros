import { CheckCircle2 } from 'lucide-react'
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'

type Props = { eventKey: string; title: string; description: string; detail?: string; children?: ReactNode }

export function SuccessState({ eventKey, title, description, detail, children }: Props) {
  const storageKey = `docmotor.celebrated.${eventKey}`
  const [visible] = useState(() => {
    try { return sessionStorage.getItem(storageKey) !== '1' } catch { return true }
  })
  useEffect(() => {
    if (!visible) return
    try { sessionStorage.setItem(storageKey, '1') } catch { /* armazenamento opcional */ }
  }, [storageKey, visible])
  if (!visible) return <section className="success-state success-state-compact" aria-label={title}><CheckCircle2 size={22} aria-hidden="true" /><div><strong>{title}</strong><p>{description}</p></div>{children}</section>
  return <section className="success-state" aria-live="polite"><div className="success-confetti" aria-hidden="true">{Array.from({ length: 10 }, (_, index) => <i key={index} style={{ '--i': index } as CSSProperties} />)}</div><div className="success-icon"><CheckCircle2 size={34} aria-hidden="true" /></div><p className="success-kicker">CONCLUÍDO</p><h2>{title}</h2><p>{description}</p>{detail && <small>{detail}</small>}{children}</section>
}
