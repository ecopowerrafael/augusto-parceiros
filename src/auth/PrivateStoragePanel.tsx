import { useEffect, useState } from 'react'

type StorageStatus = { configuredPath?: string | null; exists?: boolean; readable?: boolean; writable?: boolean; operational?: boolean; testWrite?: boolean; testRead?: boolean; errorCode?: string }

export function PrivateStoragePanel() {
  const [status, setStatus] = useState<StorageStatus | null>(null)
  const [message, setMessage] = useState('Verificando armazenamento privado…')
  useEffect(() => { void fetch('/api/admin/storage/private', { credentials: 'include' }).then(async (response) => { const result = await response.json() as StorageStatus; if (!response.ok) throw new Error(String((result as { error?: string }).error || 'STORAGE_DIAGNOSTIC_FAILED')); setStatus(result); setMessage(result.operational ? 'Armazenamento privado operacional.' : 'Armazenamento privado indisponível.') }).catch(() => setMessage('Não foi possível verificar o armazenamento privado.')) }, [])
  return <section className="auth-card"><p className="auth-kicker">ARMAZENAMENTO PRIVADO</p><h3>Documentos persistentes</h3><p className="auth-muted">Documentos de clientes, parceiros e pedidos ficam fora do diretório público e não entram no cache offline.</p><p role="status" className="auth-muted">{message}</p>{status && <div className="dashboard-notice"><strong>{status.operational ? 'Operacional' : 'Indisponível'}</strong><br />Caminho configurado: {status.configuredPath || 'Não configurado'}<br />Leitura: {status.readable ? 'OK' : 'Falha'} · Escrita: {status.writable ? 'OK' : 'Falha'}<br />Teste controlado: {status.testWrite && status.testRead ? 'Leitura e escrita confirmadas' : 'Não realizado'}</div>}</section>
}
