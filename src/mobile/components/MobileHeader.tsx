import type { ReactNode } from 'react'

export function MobileHeader({ title, backHref, action }: { title: string; backHref?: string; action?: ReactNode }) {
  return <header className="m-header"><div className="m-row"><a className="m-icon-action" href={backHref || '/'} aria-label="Voltar">‹</a><strong className="m-grow">{title}</strong></div>{action}</header>
}
