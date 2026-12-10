import type { ReactNode } from 'react'

export function MobileAccordion({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) {
  return <details className="m-accordion" open={open}><summary>{title}<span aria-hidden="true">⌄</span></summary><div>{children}</div></details>
}
