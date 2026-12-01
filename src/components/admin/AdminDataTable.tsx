import { MoreHorizontal } from 'lucide-react'
import type { ReactNode } from 'react'

export function AdminDataTable({ headers, children, className = '' }: { headers: string[]; children: ReactNode; className?: string }) {
  return <div className={`admin-data-table ${className}`.trim()} role="table">
    <div className="admin-data-table-header" role="row">{headers.map((header) => <span key={header} role="columnheader">{header}</span>)}</div>
    {children}
  </div>
}

export function AdminActionMenu({ children, label = 'Mais ações' }: { children: ReactNode; label?: string }) {
  return <details className="admin-action-menu"><summary aria-label={label} title={label}><MoreHorizontal size={18} aria-hidden="true" /></summary><div className="admin-action-menu-panel">{children}</div></details>
}
