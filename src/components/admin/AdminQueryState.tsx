import { EmptyState, LoadingState } from '../ui/DesignSystem'

type AdminQueryStateProps = {
  state: 'loading' | 'success' | 'error'
  hasItems: boolean
  error?: string
  emptyTitle?: string
  onRetry: () => void
}

export function AdminQueryState({ state, hasItems, error, emptyTitle = 'Nenhum registro encontrado.', onRetry }: AdminQueryStateProps) {
  if (state === 'loading') return <LoadingState label="Carregando informações…" />
  if (state === 'error') return <div className="dm-state dm-error-state" role="alert"><strong>Não foi possível carregar os dados.</strong><p>{error || 'Tente novamente em instantes.'}</p><button className="auth-button auth-button-small" type="button" onClick={onRetry}>Tentar novamente</button></div>
  if (!hasItems) return <EmptyState title={emptyTitle} description="Ajuste os filtros ou tente uma nova pesquisa." />
  return null
}
