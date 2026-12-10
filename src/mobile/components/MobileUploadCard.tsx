import type { ReactNode } from 'react'
import { Upload } from 'lucide-react'
import { MobileIconButton } from './MobileIconButton'

export type MobileUploadStatus = 'PENDING' | 'RECEIVED' | 'APPROVED' | 'REJECTED' | 'PROCESSING'
const statusLabels: Record<MobileUploadStatus, string> = { PENDING: 'Aguardando envio', RECEIVED: 'Recebido', APPROVED: 'Aprovado', REJECTED: 'Substituição solicitada', PROCESSING: 'Em análise' }

export function MobileUploadCard({ title, description, status, icon, uploadIcon = <Upload size={20} aria-hidden="true" />, disabled, onUpload }: { title: string; description: string; status: MobileUploadStatus; icon: ReactNode; uploadIcon?: ReactNode; disabled?: boolean; onUpload: () => void }) {
  const statusLabel = statusLabels[status]
  return <article className="m-document-card"><div className="m-icon-tile" aria-hidden="true">{icon}</div><div className="m-grow"><h3 className="m-card-title">{title}</h3><p className="m-caption">{description}</p><span className={`m-document-status m-document-status-${status.toLowerCase()}`}>{statusLabel}</span></div>{status !== 'APPROVED' && <MobileIconButton label={`Adicionar ${title}`} disabled={disabled} onClick={onUpload}>{uploadIcon}</MobileIconButton>}</article>
}
