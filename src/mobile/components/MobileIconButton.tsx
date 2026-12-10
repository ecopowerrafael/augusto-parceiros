import type { ButtonHTMLAttributes, ReactNode } from 'react'

export function MobileIconButton({ label, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode }) {
  return <button {...props} type={props.type || 'button'} className={`m-icon-action ${props.className || ''}`.trim()} aria-label={label} title={label}>{children}</button>
}
